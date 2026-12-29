package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.Member;
import com.ieeecs.chapter.repository.MemberRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/members")
class MemberController extends CrudController<Member> {
    MemberController(MemberRepository repository) {
        super(repository, Sort.by("sortOrder", "id"));
    }
}
