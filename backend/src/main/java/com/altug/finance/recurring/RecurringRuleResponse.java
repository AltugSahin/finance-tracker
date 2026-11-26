package com.altug.finance.recurring;

import com.altug.finance.common.money.Money;
import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

/** {@code nextRunDate} is null once the rule has ended. */
public record RecurringRuleResponse(
        Long id,
        Long accountId,
        Long categoryId,
        TransactionType type,
        BigDecimal amount,
        String description,
        Frequency frequency,
        int interval,
        LocalDate startDate,
        LocalDate endDate,
        LocalDate nextRunDate,
        boolean active) {

    static RecurringRuleResponse from(RecurringRule rule) {
        return new RecurringRuleResponse(
                rule.getId(),
                rule.getAccountId(),
                rule.getCategoryId(),
                rule.getType(),
                Money.normalize(rule.getAmount()),
                rule.getDescription(),
                rule.getFrequency(),
                rule.getInterval(),
                rule.getStartDate(),
                rule.getEndDate(),
                rule.getNextRunDate(),
                rule.isActive());
    }
}
