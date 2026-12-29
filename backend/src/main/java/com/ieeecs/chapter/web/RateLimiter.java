package com.ieeecs.chapter.web;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/** Counts attempts per key in fixed windows. Held in memory, which suits a single server. */
@Component
public class RateLimiter {

    private record Window(Instant ends, int count) { }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public boolean tryAcquire(String key, int limit, Duration length) {
        Instant now = Instant.now();
        windows.values().removeIf(w -> w.ends().isBefore(now));
        return windows.merge(key, new Window(now.plus(length), 1),
                (old, fresh) -> new Window(old.ends(), old.count() + 1)).count() <= limit;
    }
}
