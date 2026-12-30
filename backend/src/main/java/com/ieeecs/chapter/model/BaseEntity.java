package com.ieeecs.chapter.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@MappedSuperclass
public abstract class BaseEntity {

    /** Links must be http(s), so a javascript: address can never reach a page. */
    protected static final String LINK = "^(https?://\\S+)?$";
    /** Images come only from our own upload folder or from Cloudinary. */
    protected static final String IMAGE =
        "^(/uploads/[\\w-]+\\.(jpg|png)|https://res\\.cloudinary\\.com/[\\w-]+/image/upload/[\\w/.-]+)?$";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
}
