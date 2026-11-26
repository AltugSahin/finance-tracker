package com.altug.finance.category;

import com.altug.finance.common.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "categories")
public class Category extends BaseEntity {

    @Column(nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false, length = 100)
    private String name;

    // Fixed at creation so that it cannot contradict the transactions that use the category
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, updatable = false, length = 10)
    private CategoryType type;

    private Long parentId;

    @Column(length = 7)
    private String color;

    protected Category() {
    }

    public Category(Long userId, String name, CategoryType type, Long parentId, String color) {
        this.userId = userId;
        this.name = name;
        this.type = type;
        this.parentId = parentId;
        this.color = color;
    }

    public void update(String name, Long parentId, String color) {
        this.name = name;
        this.parentId = parentId;
        this.color = color;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public CategoryType getType() {
        return type;
    }

    public Long getParentId() {
        return parentId;
    }

    public String getColor() {
        return color;
    }
}
