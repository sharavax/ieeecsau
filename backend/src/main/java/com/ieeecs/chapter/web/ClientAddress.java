package com.ieeecs.chapter.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** The visitor's address, used only to limit repeated attempts. Online, requests arrive through Vercel. */
@Component
public class ClientAddress {

    private final String header;

    ClientAddress(@Value("${app.client-ip-header:}") String header) {
        this.header = header;
    }

    public String of(HttpServletRequest request) {
        String forwarded = header.isEmpty() ? null : request.getHeader(header);
        return forwarded == null || forwarded.isBlank() ? request.getRemoteAddr() : forwarded;
    }
}
