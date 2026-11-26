package com.altug.finance.report;

import java.math.BigDecimal;
import java.util.List;

/**
 * Breakdown of one currency, largest first. Shares are percentages of this group's total and add up
 * to exactly 100. Transactions without a category have a null id and name.
 */
public record CategoryReport(String currency, BigDecimal total, List<Item> categories) {

    public record Item(Long categoryId, String name, String color, BigDecimal total, BigDecimal share) {
    }
}
