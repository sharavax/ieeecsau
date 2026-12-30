package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.StoredPhoto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StoredPhotoRepository extends JpaRepository<StoredPhoto, String> {
}
