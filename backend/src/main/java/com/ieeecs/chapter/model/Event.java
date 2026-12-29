package com.ieeecs.chapter.model;

import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "chapter_events")
public class Event extends BaseEntity {

    @NotBlank @Size(max = 150)
    private String title;

    @NotBlank @Size(max = 40)
    private String type;

    @NotNull
    private LocalDate startDate;

    private LocalDate endDate;

    @Size(max = 60)
    private String timeText;

    @Size(max = 150)
    private String venue;

    @NotBlank @Size(max = 300)
    private String summary;

    /** Blank lines separate paragraphs. */
    @Size(max = 8000) @Column(length = 8000)
    private String description;

    /** One per line. */
    @Size(max = 1000) @Column(length = 1000)
    private String speakers;

    /** One per line. */
    @Size(max = 1000) @Column(length = 1000)
    private String winners;

    @PositiveOrZero
    private Integer attendance;

    @Size(max = 250) @Pattern(regexp = LINK, message = "Start the link with https://")
    private String registerUrl;

    @Pattern(regexp = IMAGE, message = "Upload the poster instead of typing an address")
    private String posterUrl;

    /** Shown large on the home page. The newest featured event wins. */
    private Boolean featured;

    /** The first photo is the cover. */
    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    @Size(max = 30)
    private List<@Pattern(regexp = IMAGE) String> photos = new ArrayList<>();

    @AssertTrue(message = "The end date is before the start date")
    private boolean isDateRangeValid() {
        return startDate == null || endDate == null || !endDate.isBefore(startDate);
    }
}
