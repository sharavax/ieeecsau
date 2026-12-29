package com.ieeecs.chapter.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

/** A public summary. Budgets, attendance and full minutes do not belong here. */
@Getter
@Setter
@Entity
@Table(name = "chapter_meetings")
public class Meeting extends BaseEntity {

    @NotBlank @Size(max = 150)
    private String title;

    @NotNull
    private LocalDate meetingDate;

    @Size(max = 150)
    private String venue;

    /** One item per line. */
    @Size(max = 3000) @Column(length = 3000)
    private String agenda;

    /** One item per line. */
    @Size(max = 3000) @Column(length = 3000)
    private String decisions;
}
