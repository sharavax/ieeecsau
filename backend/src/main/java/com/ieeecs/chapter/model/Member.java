package com.ieeecs.chapter.model;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "chapter_members")
public class Member extends BaseEntity {

    public enum Body { FACULTY, SENIOR, JUNIOR }

    @NotBlank @Size(max = 100)
    private String name;

    @NotNull @Enumerated(EnumType.STRING)
    private Body body;

    @NotBlank @Size(max = 100)
    private String position;

    /** Links a senior lead to the junior members of the same committee. Empty for the core team. */
    @Size(max = 60)
    private String committee;

    @Size(max = 200)
    private String responsibility;

    @NotBlank @Pattern(regexp = "^\\d{4}-\\d{2}$", message = "Use the form 2026-27")
    private String termYear;

    @Pattern(regexp = IMAGE, message = "Upload the photo instead of typing an address")
    private String photoUrl;

    @Size(max = 250) @Pattern(regexp = LINK, message = "Start the link with https://")
    private String linkedin;

    @Size(max = 250) @Pattern(regexp = LINK, message = "Start the link with https://")
    private String github;

    private int sortOrder;
}
