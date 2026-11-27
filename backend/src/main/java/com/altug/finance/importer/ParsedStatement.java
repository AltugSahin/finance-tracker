package com.altug.finance.importer;

import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Result of reading a statement. Row numbers count records from 1, including any preamble and the
 * header, so they match the line shown by a spreadsheet.
 */
public record ParsedStatement(List<Row> rows, List<RowError> errors) {

    /** The amount is positive with two decimals; the direction is given by the type. */
    public record Row(long row, LocalDate date, TransactionType type, BigDecimal amount, String description) {
    }

    public record RowError(long row, RowProblem code, String message) {
    }
}
