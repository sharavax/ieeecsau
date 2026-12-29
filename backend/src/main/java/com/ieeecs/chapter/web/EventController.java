package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.Event;
import com.ieeecs.chapter.repository.EventRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
class EventController extends CrudController<Event> {
    EventController(EventRepository repository) {
        super(repository, Sort.by("startDate").descending());
    }
}
