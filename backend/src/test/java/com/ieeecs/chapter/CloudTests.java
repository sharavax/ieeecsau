package com.ieeecs.chapter;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpServer;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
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

/** Runs the online setup against a real PostgreSQL and a stand-in for Cloudinary. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("cloud")
class CloudTests {

    private static final String PHOTO = "https://res.cloudinary.com/demo/image/upload/v1/ieeecsau/abc.jpg";
    private static EmbeddedPostgres postgres;
    private static HttpServer cloudinary;
    private static volatile String uploadForm = "";

    @Autowired MockMvc mvc;

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) throws IOException {
        postgres = EmbeddedPostgres.start();
        cloudinary = HttpServer.create(new InetSocketAddress(0), 0);
        cloudinary.createContext("/v1_1/demo/image/upload", exchange -> {
            uploadForm = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1);
            byte[] answer = ("{\"secure_url\":\"" + PHOTO + "\"}").getBytes();
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, answer.length);
            exchange.getResponseBody().write(answer);
            exchange.close();
        });
        cloudinary.start();
        registry.add("DATABASE_URL", () -> "postgresql://postgres:p%40ss@localhost:" + postgres.getPort()
            + "/postgres?sslmode=disable&channel_binding=prefer");
        registry.add("CLOUDINARY_URL", () -> "cloudinary://key:secret@demo");
        registry.add("ADMIN_PASSWORD", () -> "a-long-test-password");
        registry.add("app.cloudinary-api", () -> "http://localhost:" + cloudinary.getAddress().getPort());
    }

    @AfterAll
    static void stop() throws IOException {
        cloudinary.stop(0);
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
    void photosGoToCloudinaryAndEventsKeepThem() throws Exception {
        var png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", png);
        mvc.perform(multipart("/api/uploads").file(new MockMultipartFile("file", png.toByteArray())).with(admin()).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.url").value(PHOTO));
        assertTrue(uploadForm.contains("name=\"signature\"") && uploadForm.contains("name=\"api_key\""), uploadForm);
        assertTrue(!uploadForm.contains("secret"), "the secret must never be sent");

        String event = """
            {"title":"Café “quotes”","type":"Talk","startDate":"2026-01-10","summary":"s","photos":["%s"]}""".formatted(PHOTO);
        String saved = mvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON).content(event).with(admin()).with(csrf()))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String url = "/api/events/" + JsonPath.read(saved, "$.id");
        mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(event.replace("Talk", "Workshop")).with(admin()).with(csrf()))
            .andExpect(status().isOk());
        mvc.perform(get(url)).andExpect(jsonPath("$.type").value("Workshop"))
            .andExpect(jsonPath("$.title").value(startsWith("Café"))).andExpect(jsonPath("$.photos[0]").value(PHOTO));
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
