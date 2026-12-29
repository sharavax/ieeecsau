package com.ieeecs.chapter.web;

import com.ieeecs.chapter.model.BaseEntity;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * List, read, create, update and delete for one kind of record.
 * SecurityConfig makes reads public and limits every write to the signed-in admin.
 */
abstract class CrudController<T extends BaseEntity> {

    private final JpaRepository<T, Long> repository;
    private final Sort sort;

    CrudController(JpaRepository<T, Long> repository, Sort sort) {
        this.repository = repository;
        this.sort = sort;
    }

    @GetMapping
    List<T> list() {
        return repository.findAll(sort);
    }

    @GetMapping("/{id}")
    T get(@PathVariable Long id) {
        return repository.findById(id).orElseThrow(CrudController::notFound);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    T create(@Valid @RequestBody T body) {
        body.setId(null);
        return repository.save(body);
    }

    @PutMapping("/{id}")
    T update(@PathVariable Long id, @Valid @RequestBody T body) {
        requireExists(id);
        body.setId(id);
        return repository.save(body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        requireExists(id);
        repository.deleteById(id);
    }

    private void requireExists(Long id) {
        if (!repository.existsById(id)) {
            throw notFound();
        }
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
