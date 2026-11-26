package com.altug.finance.importer;

import java.nio.charset.Charset;
import java.util.List;

/** Describes one statement layout; see import-profiles.yml. */
public record BankProfile(
        char delimiter,
        String datePattern,
        char decimalSeparator,
        char groupingSeparator,
        Charset fallbackCharset,
        Columns columns,
        // For statements that write spending as positive; applies to the signed amount column only
        boolean invertSign) {

    public BankProfile {
        if (decimalSeparator == groupingSeparator) {
            throw new IllegalArgumentException("Decimal and grouping separators must differ.");
        }
        if (columns.date().isEmpty() || columns.description().isEmpty()) {
            throw new IllegalArgumentException("A profile needs date and description columns.");
        }
        if (columns.amount().isEmpty() && (columns.debit().isEmpty() || columns.credit().isEmpty())) {
            throw new IllegalArgumentException("A profile needs an amount column, or debit and credit.");
        }
    }

    public record Columns(
            List<String> date,
            List<String> description,
            List<String> amount,
            List<String> debit,
            List<String> credit) {

        public Columns {
            date = date == null ? List.of() : List.copyOf(date);
            description = description == null ? List.of() : List.copyOf(description);
            amount = amount == null ? List.of() : List.copyOf(amount);
            debit = debit == null ? List.of() : List.copyOf(debit);
            credit = credit == null ? List.of() : List.copyOf(credit);
        }
    }
}
