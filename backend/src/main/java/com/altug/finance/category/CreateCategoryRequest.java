package com.altug.finance.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateCategoryRequest(
        @NotBlank @Size(max = 100) String name,
        @NotNull CategoryType type,
        Long parentId,
        @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "must be a color like #1a2b3c") String color) {

    public CreateCategoryRequest {
        name = name == null ? null : name.strip();
    }
}
