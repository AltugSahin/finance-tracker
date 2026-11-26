package com.altug.finance.category;

/** Categories every new user starts with. They are ordinary rows afterwards. */
enum DefaultCategory {
    SALARY(CategoryType.INCOME, "Salary", "Maaş", "#2e7d32"),
    INVESTMENT(CategoryType.INCOME, "Investment", "Yatırım", "#00897b"),
    OTHER_INCOME(CategoryType.INCOME, "Other", "Diğer", "#757575"),

    GROCERIES(CategoryType.EXPENSE, "Groceries", "Market", "#ef6c00"),
    RENT(CategoryType.EXPENSE, "Rent", "Kira", "#6d4c41"),
    BILLS(CategoryType.EXPENSE, "Bills", "Faturalar", "#c62828"),
    TRANSPORT(CategoryType.EXPENSE, "Transport", "Ulaşım", "#1565c0"),
    DINING(CategoryType.EXPENSE, "Dining out", "Yeme İçme", "#ad1457"),
    HEALTH(CategoryType.EXPENSE, "Health", "Sağlık", "#00838f"),
    EDUCATION(CategoryType.EXPENSE, "Education", "Eğitim", "#4527a0"),
    ENTERTAINMENT(CategoryType.EXPENSE, "Entertainment", "Eğlence", "#6a1b9a"),
    SHOPPING(CategoryType.EXPENSE, "Shopping", "Alışveriş", "#f9a825"),
    OTHER_EXPENSE(CategoryType.EXPENSE, "Other", "Diğer", "#546e7a");

    private final CategoryType type;
    private final String english;
    private final String turkish;
    private final String color;

    DefaultCategory(CategoryType type, String english, String turkish, String color) {
        this.type = type;
        this.english = english;
        this.turkish = turkish;
        this.color = color;
    }

    Category toCategory(Long userId, String locale) {
        String name = "tr".equals(locale) ? turkish : english;
        return new Category(userId, name, type, null, color);
    }
}
