package com.ieeecs.chapter.web;

import java.security.Principal;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AuthController {

    /** Tells the admin page whether to show the sign-in form, and hands out the CSRF cookie. */
    @GetMapping("/api/auth/me")
    Map<String, Boolean> me(Principal principal) {
        return Map.of("signedIn", principal != null);
    }
}
