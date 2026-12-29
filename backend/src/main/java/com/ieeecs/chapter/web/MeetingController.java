package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.Meeting;
import com.ieeecs.chapter.repository.MeetingRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/meetings")
class MeetingController extends CrudController<Meeting> {
    MeetingController(MeetingRepository repository) {
        super(repository, Sort.by("meetingDate").descending());
    }
}
