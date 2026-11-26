package com.altug.finance.recurring;

import com.altug.finance.common.money.Money;
import com.altug.finance.transaction.TransactionType;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Used both to create and to fully replace a rule. {@code interval} defaults to 1. An omitted
 * {@code active} means true for a new rule and "unchanged" for an existing one, so that editing a
 * paused rule does not resume it by accident.
 */
public record RecurringRuleRequest(
        @NotNull Long accountId,
        Long categoryId,
        @NotNull TransactionType type,
        @NotNull @Positive @Digits(integer = Money.INTEGER_DIGITS, fraction = Money.SCALE) BigDecimal amount,
        @Size(max = 255) String description,
        @NotNull Frequency frequency,
        @Min(1) @Max(365) Integer interval,
        @NotNull LocalDate startDate,
        LocalDate endDate,
        Boolean active) {

    public RecurringRuleRequest {
        interval = interval == null ? 1 : interval;
    }

    Schedule schedule() {
        return new Schedule(startDate, frequency, interval, endDate);
    }
}
