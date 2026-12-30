package com.ieeecs.chapter.web;

import java.security.Principal;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AuthController {

    /** Lets Render see that the app is up without waking the database. */
    @GetMapping("/api/health")
    Map<String, String> health() {
        return Map.of("status", "ok");
    }

    /** Tells the admin page whether to show the sign-in form, and hands out the CSRF cookie. */
    @GetMapping("/api/auth/me")
    Map<String, Boolean> me(Principal principal) {
        return Map.of("signedIn", principal != null);
    }
}
