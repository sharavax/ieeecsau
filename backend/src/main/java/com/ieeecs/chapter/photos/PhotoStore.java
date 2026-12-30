package com.ieeecs.chapter.photos;

import java.io.IOException;

/** Where uploaded photos are kept: a folder on this computer, or the database when online. */
public interface PhotoStore {

    /** Saves the photo and returns the address pages should use for it. */
    String save(byte[] photo, String extension) throws IOException;
}
