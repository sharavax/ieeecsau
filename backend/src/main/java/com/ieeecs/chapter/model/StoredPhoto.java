package com.ieeecs.chapter.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A photo kept in the database, used online where the server's own files don't last. */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "stored_photos")
public class StoredPhoto {

    /** The file name, such as 3f2a….jpg. The small copy ends in _s.jpg. */
    @Id @Column(length = 60)
    private String name;

    @Column(nullable = false, length = 10_000_000)
    private byte[] content;
}
