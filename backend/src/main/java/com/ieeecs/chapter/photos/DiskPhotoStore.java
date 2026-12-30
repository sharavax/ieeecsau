package com.ieeecs.chapter.photos;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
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
        byte[] small = SmallCopy.of(photo);
        String id = UUID.randomUUID().toString();
        Files.createDirectories(folder);
        Files.write(folder.resolve(id + "." + extension), photo);
        Files.write(folder.resolve(id + "_s.jpg"), small);
        return "/uploads/" + id + "." + extension;
    }
}
