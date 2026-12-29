package com.ieeecs.chapter.repository;

import com.ieeecs.chapter.model.Member;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, Long> {
}
