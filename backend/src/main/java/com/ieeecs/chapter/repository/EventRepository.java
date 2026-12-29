package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, Long> {
}
