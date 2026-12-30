package com.ieeecs.chapter;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Runs the online setup against a real PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("cloud")
class CloudTests {

    private static EmbeddedPostgres postgres;

    @Autowired MockMvc mvc;

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) throws IOException {
        postgres = EmbeddedPostgres.start();
        registry.add("DATABASE_URL", () -> "postgresql://postgres:p%40ss@localhost:" + postgres.getPort()
            + "/postgres?sslmode=disable&channel_binding=prefer");
        registry.add("ADMIN_PASSWORD", () -> "a-long-test-password");
    }

    @AfterAll
    static void stop() throws IOException {
        postgres.close();
    }

    private static RequestPostProcessor admin() {
        return user("admin").roles("ADMIN");
    }

    @Test
    void startsEmptyAndReportsHealthy() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk());
        mvc.perform(get("/api/members")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void photosLiveInTheDatabaseAndEventsKeepThem() throws Exception {
        var png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", png);
        String uploaded = mvc.perform(multipart("/api/uploads").file(new MockMultipartFile("file", png.toByteArray())).with(admin()).with(csrf()))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String photo = JsonPath.read(uploaded, "$.url");
        mvc.perform(get(photo)).andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_PNG))
            .andExpect(content().bytes(png.toByteArray())).andExpect(header().string("Cache-Control", containsString("immutable")));
        mvc.perform(get(photo.replace(".png", "_s.jpg"))).andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_JPEG));
        mvc.perform(get("/uploads/missing.jpg")).andExpect(status().isNotFound());

        String event = """
            {"title":"Café “quotes”","type":"Talk","startDate":"2026-01-10","summary":"s","photos":["%s"]}""".formatted(photo);
        String saved = mvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON).content(event).with(admin()).with(csrf()))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String url = "/api/events/" + JsonPath.read(saved, "$.id");
        mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(event.replace("Talk", "Workshop")).with(admin()).with(csrf()))
            .andExpect(status().isOk());
        mvc.perform(get(url)).andExpect(jsonPath("$.type").value("Workshop"))
            .andExpect(jsonPath("$.title").value(startsWith("Café"))).andExpect(jsonPath("$.photos[0]").value(photo));
    }

    @Test
    void imagesFromOtherSitesAreRejected() throws Exception {
        mvc.perform(post("/api/members").contentType(MediaType.APPLICATION_JSON).with(admin()).with(csrf()).content("""
            {"name":"A","body":"SENIOR","position":"P","termYear":"2026-27","photoUrl":"https://evil.example/x.jpg"}"""))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.photoUrl").exists());
    }

    @Test
    void messageLimitCountsEachVisitorSeparately() throws Exception {
        for (int i = 0; i < 6; i++) {
            mvc.perform(message("1.1.1.1")).andExpect(status().is(i < 5 ? 204 : 429));
        }
        mvc.perform(message("2.2.2.2")).andExpect(status().isNoContent());
    }

    private static org.springframework.test.web.servlet.RequestBuilder message(String visitor) {
        return post("/api/messages").contentType(MediaType.APPLICATION_JSON).with(csrf()).header("x-vercel-forwarded-for", visitor)
            .content("{\"name\":\"A\",\"email\":\"a@example.com\",\"message\":\"Hi\"}");
    }
}
