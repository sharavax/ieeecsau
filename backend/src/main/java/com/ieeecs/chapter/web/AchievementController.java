package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.Achievement;
import com.ieeecs.chapter.repository.AchievementRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/achievements")
class AchievementController extends CrudController<Achievement> {
    AchievementController(AchievementRepository repository) {
        super(repository, Sort.by("sortOrder", "id"));
    }
}
