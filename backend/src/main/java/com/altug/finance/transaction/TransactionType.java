package com.altug.finance.transaction;

import com.altug.finance.category.CategoryType;

public enum TransactionType {
    INCOME,
    EXPENSE;

    boolean accepts(CategoryType categoryType) {
        return name().equals(categoryType.name());
    }
}
