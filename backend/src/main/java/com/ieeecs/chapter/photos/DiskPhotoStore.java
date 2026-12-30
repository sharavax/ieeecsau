package com.ieeecs.chapter.photos;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!cloud")
class DiskPhotoStore implements PhotoStore {

    private final Path folder;

    DiskPhotoStore(@Value("${app.upload-dir}") Path folder) {
        this.folder = folder;
    }

    @Override
    public String save(byte[] photo, String extension) throws IOException {
        String id = UUID.randomUUID().toString();
        String name = id + "." + extension;
        Files.createDirectories(folder);
        Files.write(folder.resolve(name), photo);
        saveSmallCopy(folder.resolve(name), folder.resolve(id + "_s.jpg"));
        return "/uploads/" + name;
    }

    /** Lists and the gallery load this 640 px copy instead of the full photo. */
    private static void saveSmallCopy(Path from, Path to) throws IOException {
        BufferedImage full = ImageIO.read(from.toFile());
        if (full == null) {
            Files.delete(from);
            throw new IOException("Not a readable image");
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
}
