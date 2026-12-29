package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MeetingRepository extends JpaRepository<Meeting, Long> {
}
