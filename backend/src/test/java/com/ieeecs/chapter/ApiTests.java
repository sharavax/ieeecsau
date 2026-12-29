package com.ieeecs.chapter;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiTests {

    private static final String EVENT = """
        {"title":"Test","type":"Talk","startDate":"2030-01-10","summary":"s","registerUrl":"%s"}""";

    @Autowired MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body).with(csrf());
    }

    private static MockHttpServletRequestBuilder asAdmin(MockHttpServletRequestBuilder request) {
        return request.with(user("admin").roles("ADMIN"));
    }

    @Test
    void visitorsSeeTheTeamWithoutRollNumbers() throws Exception {
        mvc.perform(get("/api/members")).andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(44))
            .andExpect(jsonPath("$[0].name").value("Sharavan"))
            .andExpect(content().string(not(containsString("25EG"))));
    }

    @Test
    void visitorsCannotWriteOrReadMessages() throws Exception {
        mvc.perform(json(post("/api/events"), EVENT.formatted(""))).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/members/1").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/messages")).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/uploads").file("file", new byte[1]).with(csrf())).andExpect(status().isUnauthorized());
    }

    @Test
    void achievementsArePublicToReadAndAdminToWrite() throws Exception {
        String body = """
            {"title":"Award","person":"Someone"}""";
        mvc.perform(json(post("/api/achievements"), body)).andExpect(status().isUnauthorized());
        mvc.perform(asAdmin(json(post("/api/achievements"), body))).andExpect(status().isCreated());
        mvc.perform(get("/api/achievements")).andExpect(jsonPath("$[0].title").value("Award"));
    }

    @Test
    void writesNeedACsrfToken() throws Exception {
        mvc.perform(asAdmin(delete("/api/members/1"))).andExpect(status().isForbidden());
    }

    @Test
    void adminCanCreateEditAndDeleteAnEvent() throws Exception {
        String saved = mvc.perform(asAdmin(json(post("/api/events"), EVENT.formatted("https://example.com"))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.startDate").value("2030-01-10"))
            .andReturn().getResponse().getContentAsString();
        String url = "/api/events/" + com.jayway.jsonpath.JsonPath.read(saved, "$.id");
        mvc.perform(asAdmin(json(put(url), EVENT.formatted("").replace("Test", "Renamed")))).andExpect(status().isOk());
        mvc.perform(get(url)).andExpect(jsonPath("$.title").value("Renamed"));
        mvc.perform(asAdmin(delete(url).with(csrf()))).andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());
    }

    @Test
    void badEventsAreRejectedWithAReason() throws Exception {
        mvc.perform(asAdmin(json(post("/api/events"), EVENT.formatted("javascript:alert(1)"))))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.registerUrl").exists());
        mvc.perform(asAdmin(json(post("/api/events"),
                EVENT.formatted("").replace("\"summary\"", "\"endDate\":\"2029-01-01\",\"summary\""))))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.endDate").exists());
    }

    @Test
    void signInChecksThePassword() throws Exception {
        mvc.perform(post("/api/auth/login").param("username", "admin").param("password", "wrong").with(csrf()))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").param("username", "admin").param("password", "test-password").with(csrf()))
            .andExpect(status().isNoContent());
    }

    @Test
    void contactFormValidatesThenLimitsRepeats() throws Exception {
        String ok = """
            {"name":"A","email":"a@example.com","message":"Hello"}""";
        mvc.perform(json(post("/api/messages"), ok.replace("a@example.com", "nope")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.email").exists());
        for (int i = 0; i < 5; i++) {
            mvc.perform(json(post("/api/messages"), ok)).andExpect(status().isNoContent());
        }
        mvc.perform(json(post("/api/messages"), ok)).andExpect(status().isTooManyRequests());
        mvc.perform(asAdmin(get("/api/messages"))).andExpect(jsonPath("$.length()").value(5));
    }

    @Test
    void uploadsMustBeRealImages() throws Exception {
        mvc.perform(multipart("/api/uploads").with(user("admin").roles("ADMIN"))
                .file(new MockMultipartFile("file", "x.png", "image/png", "<script>".getBytes())).with(csrf()))
            .andExpect(status().isUnsupportedMediaType());
        var png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", png);
        mvc.perform(multipart("/api/uploads").with(user("admin").roles("ADMIN"))
                .file(new MockMultipartFile("file", "x.html", "text/html", png.toByteArray())).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.url").value(startsWith("/uploads/")));
        try (var files = java.nio.file.Files.list(java.nio.file.Path.of("target/test-uploads"))) {
            org.junit.jupiter.api.Assertions.assertTrue(files.anyMatch(f -> f.toString().endsWith("_s.jpg")));
        }
    }

    @Test
    void pageAddressesOpenTheReactApp() throws Exception {
        for (String path : new String[] {"/team", "/events/3", "/admin"}) {
            mvc.perform(get(path)).andExpect(forwardedUrl("/index.html"));
        }
        mvc.perform(get("/api/nothing")).andExpect(status().isNotFound());
    }
}
