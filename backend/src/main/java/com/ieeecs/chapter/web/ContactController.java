package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.ContactMessage;
import com.ieeecs.chapter.repository.ContactMessageRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Anyone can send a message. Only the admin can read or delete them. */
@RestController
@RequestMapping("/api/messages")
class ContactController {

    private final ContactMessageRepository repository;
    private final RateLimiter limiter;
    private final ClientAddress address;

    ContactController(ContactMessageRepository repository, RateLimiter limiter, ClientAddress address) {
        this.repository = repository;
        this.limiter = limiter;
        this.address = address;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void send(@Valid @RequestBody ContactMessage message, HttpServletRequest request) {
        if (!limiter.tryAcquire("message:" + address.of(request), 5, Duration.ofHours(1))
                || !limiter.tryAcquire("messages", 200, Duration.ofDays(1))) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        }
        message.setId(null);
        message.setReceivedAt(Instant.now());
        repository.save(message);
    }

    @GetMapping
    List<ContactMessage> list() {
        return repository.findAll(Sort.by("receivedAt").descending());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        repository.deleteById(id);
    }
}
