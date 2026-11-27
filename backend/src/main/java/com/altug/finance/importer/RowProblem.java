package com.altug.finance.importer;

/** Why a statement row was rejected. The name is a stable code that clients translate. */
public enum RowProblem {
    INVALID_DATE("Invalid date."),
    INVALID_AMOUNT("Invalid amount format."),
    TOO_MANY_DECIMALS("Amount has more than 2 decimals."),
    AMOUNT_TOO_LARGE("Amount is too large."),
    ZERO_AMOUNT("Amount is zero."),
    MISSING_AMOUNT("Amount is missing."),
    DEBIT_AND_CREDIT("Both debit and credit are filled in."),
    NEGATIVE_CREDIT("Credit amount is negative.");

    private final String message;

    RowProblem(String message) {
        this.message = message;
    }

    public String message() {
        return message;
    }
}
