package com.altug.finance.category;

import com.altug.finance.auth.CurrentUserId;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/categories")
public class CategoryController {

    private final CategoryService categoryService;

    CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryResponse> list(
            @CurrentUserId Long userId,
            @RequestParam(required = false) CategoryType type) {
        return categoryService.list(userId, type);
    }

    @GetMapping("/{id}")
    public CategoryResponse get(@CurrentUserId Long userId, @PathVariable Long id) {
        return categoryService.get(userId, id);
    }

    @PostMapping
    public ResponseEntity<CategoryResponse> create(
            @CurrentUserId Long userId,
            @Valid @RequestBody CreateCategoryRequest request) {
        CategoryResponse created = categoryService.create(userId, request);
        return ResponseEntity.created(URI.create("/api/v1/categories/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public CategoryResponse update(
            @CurrentUserId Long userId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateCategoryRequest request) {
        return categoryService.update(userId, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@CurrentUserId Long userId, @PathVariable Long id) {
        categoryService.delete(userId, id);
    }
}
