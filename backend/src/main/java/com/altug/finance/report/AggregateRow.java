package com.altug.finance.report;

import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;

/** Transactions summed per account, category, type and calendar month. */
record AggregateRow(
        Long accountId,
        Long categoryId,
        TransactionType type,
        Integer year,
        Integer month,
        BigDecimal total) {
}
