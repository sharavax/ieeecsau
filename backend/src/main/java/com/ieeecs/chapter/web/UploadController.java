package com.ieeecs.chapter.web;

import com.ieeecs.chapter.photos.PhotoStore;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Map;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
class UploadController {

    private final PhotoStore store;

    UploadController(PhotoStore store) {
        this.store = store;
    }

    @PostMapping("/api/uploads")
    Map<String, String> upload(@RequestParam MultipartFile file) throws IOException {
        // The name and type sent by the browser are ignored: the type comes from the file's own content.
        byte[] photo = file.getBytes();
        return Map.of("url", store.save(photo, extension(photo)));
    }

    private static String extension(byte[] photo) throws IOException {
        try (ImageInputStream image = ImageIO.createImageInputStream(new ByteArrayInputStream(photo))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(image);
            String format = readers.hasNext() ? readers.next().getFormatName().toLowerCase() : "";
            return switch (format) {
                case "jpeg", "jpg" -> "jpg";
                case "png" -> "png";
                default -> throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
            };
        }
    }
}
