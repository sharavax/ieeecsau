package com.ieeecs.chapter.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** React handles page addresses, so opening or refreshing any of them serves the same index.html. */
@Controller
class PageController {

    @GetMapping({"/{page:[^.]*}", "/events/{id:\\d+}"})
    String page() {
        return "forward:/index.html";
    }
}
