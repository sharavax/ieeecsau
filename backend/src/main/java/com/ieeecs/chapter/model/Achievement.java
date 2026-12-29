package com.ieeecs.chapter.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/** An award or recognition a member received outside our own events. */
@Getter
@Setter
@Entity
@Table(name = "chapter_achievements")
public class Achievement extends BaseEntity {

    @NotBlank @Size(max = 150)
    private String title;

    @NotBlank @Size(max = 100)
    private String person;

    @Size(max = 250)
    private String detail;

    @Pattern(regexp = IMAGE, message = "Upload the photo instead of typing an address")
    private String photoUrl;

    private int sortOrder;
}
