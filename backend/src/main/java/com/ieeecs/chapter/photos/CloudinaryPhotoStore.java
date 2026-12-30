package com.ieeecs.chapter.photos;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Render deletes files when the app restarts, so online photos are kept by Cloudinary. */
@Component
@Profile("cloud")
class CloudinaryPhotoStore implements PhotoStore {

    private static final String FOLDER = "ieeecsau";

    private final RestClient http;
    private final String cloud;
    private final String key;
    private final String secret;

    CloudinaryPhotoStore(@Value("${app.cloudinary-url}") String address,
                         @Value("${app.cloudinary-api:https://api.cloudinary.com}") String api) {
        // People often copy the whole line, so CLOUDINARY_URL= at the start is accepted too.
        URI uri = URI.create(address.strip().replaceFirst("^CLOUDINARY_URL=", ""));
        if (!"cloudinary".equals(uri.getScheme()) || uri.getUserInfo() == null || !uri.getUserInfo().contains(":")) {
            throw new IllegalArgumentException("CLOUDINARY_URL must look like cloudinary://key:secret@cloud-name");
        }
        String[] login = uri.getUserInfo().split(":", 2);
        this.key = login[0];
        this.secret = login[1];
        this.cloud = uri.getAuthority().substring(uri.getAuthority().lastIndexOf('@') + 1);
        this.http = RestClient.create(api);
    }

    @Override
    public String save(byte[] photo, String extension) throws IOException {
        String time = String.valueOf(Instant.now().getEpochSecond());
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(photo) {
            @Override
            public String getFilename() {
                return "photo." + extension;
            }
        });
        form.add("api_key", key);
        form.add("timestamp", time);
        form.add("folder", FOLDER);
        form.add("signature", sha1("folder=" + FOLDER + "&timestamp=" + time + secret));
        try {
            Map<String, Object> saved = http.post().uri("/v1_1/{cloud}/image/upload", cloud)
                .contentType(MediaType.MULTIPART_FORM_DATA).body(form).retrieve()
                .body(new ParameterizedTypeReference<>() { });
            return (String) saved.get("secure_url");
        } catch (RestClientException e) {
            throw new IOException("Cloudinary did not accept the photo", e);
        }
    }

    private static String sha1(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-1").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
