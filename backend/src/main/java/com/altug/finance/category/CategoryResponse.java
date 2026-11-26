package com.altug.finance.category;

public record CategoryResponse(Long id, String name, CategoryType type, Long parentId, String color) {

    static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getType(),
                category.getParentId(),
                category.getColor());
    }
}
