package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.ContactMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {
}
