package com.altug.finance.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Full replacement of the editable fields. The type cannot be changed. */
public record UpdateCategoryRequest(
        @NotBlank @Size(max = 100) String name,
        Long parentId,
        @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "must be a color like #1a2b3c") String color) {

    public UpdateCategoryRequest {
        name = name == null ? null : name.strip();
    }
}
