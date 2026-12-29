package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.Achievement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
}
