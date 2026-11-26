package com.altug.finance.importer;

import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** What committing the same file would do. Duplicates are already in the account and get skipped. */
public record PreviewResponse(
        int newCount,
        int duplicateCount,
        List<Row> rows,
        List<ParsedStatement.RowError> errors) {

    public record Row(
            long row,
            LocalDate date,
            TransactionType type,
            BigDecimal amount,
            String description,
            boolean duplicate) {
    }
}
