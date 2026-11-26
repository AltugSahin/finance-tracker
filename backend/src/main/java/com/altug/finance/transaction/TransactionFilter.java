package com.altug.finance.transaction;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;

/** Optional criteria, combined with AND. Both date bounds are inclusive. */
public record TransactionFilter(
        @DateTimeFormat(iso = ISO.DATE) LocalDate from,
        @DateTimeFormat(iso = ISO.DATE) LocalDate to,
        Long accountId,
        Long categoryId,
        TransactionType type,
        String q) {
}
