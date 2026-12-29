package com.ieeecs.chapter.web;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
class UploadController {

    private final Path folder;

    UploadController(@Value("${app.upload-dir}") Path folder) {
        this.folder = folder;
    }

    @PostMapping("/api/uploads")
    Map<String, String> upload(@RequestParam MultipartFile file) throws IOException {
        // The name and type sent by the browser are ignored: both come from the file's own content.
        String id = UUID.randomUUID().toString();
        String name = id + "." + extension(file);
        Files.createDirectories(folder);
        try (var in = file.getInputStream()) {
            Files.copy(in, folder.resolve(name));
        }
        saveSmallCopy(folder.resolve(name), folder.resolve(id + "_s.jpg"));
        return Map.of("url", "/uploads/" + name);
    }

    /** Lists and the gallery load this 640 px copy instead of the full photo. */
    private static void saveSmallCopy(Path from, Path to) throws IOException {
        BufferedImage full = ImageIO.read(from.toFile());
        if (full == null) {
            Files.delete(from);
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        }
        double scale = Math.min(1, 640.0 / Math.max(full.getWidth(), full.getHeight()));
        int w = Math.max(1, (int) Math.round(full.getWidth() * scale));
        int h = Math.max(1, (int) Math.round(full.getHeight() * scale));
        BufferedImage small = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = small.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(full, 0, 0, w, h, Color.WHITE, null);
        g.dispose();
        ImageIO.write(small, "jpg", to.toFile());
    }

    private static String extension(MultipartFile file) throws IOException {
        try (var in = file.getInputStream(); ImageInputStream image = ImageIO.createImageInputStream(in)) {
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
