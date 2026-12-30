package com.ieeecs.chapter.photos;

import com.ieeecs.chapter.model.StoredPhoto;
import com.ieeecs.chapter.repository.StoredPhotoRepository;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Render deletes files when the app restarts, so online photos live in the database. */
@RestController
@Profile("cloud")
class DatabasePhotoStore implements PhotoStore {

    private final StoredPhotoRepository photos;

    DatabasePhotoStore(StoredPhotoRepository photos) {
        this.photos = photos;
    }

    @Override
    public String save(byte[] photo, String extension) throws IOException {
        String id = UUID.randomUUID().toString();
        photos.saveAll(List.of(
            new StoredPhoto(id + "." + extension, photo),
            new StoredPhoto(id + "_s.jpg", SmallCopy.of(photo))));
        return "/uploads/" + id + "." + extension;
    }

    @GetMapping("/uploads/{name}")
    ResponseEntity<byte[]> photo(@PathVariable String name) {
        // A name is never reused, so browsers and Vercel may keep the photo for good.
        return photos.findById(name)
            .map(p -> ResponseEntity.ok()
                .contentType(name.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body(p.getContent()))
            .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
