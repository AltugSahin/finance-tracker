package com.altug.finance.transaction;

import com.altug.finance.common.money.Money;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Used both to create and to fully replace a transaction. */
public record TransactionRequest(
        @NotNull Long accountId,
        Long categoryId,
        @NotNull TransactionType type,
        @NotNull @Positive @Digits(integer = Money.INTEGER_DIGITS, fraction = Money.SCALE) BigDecimal amount,
        @NotNull LocalDate date,
        @Size(max = 255) String description,
        @Size(max = 1000) String note) {
}
