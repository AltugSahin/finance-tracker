package com.altug.finance.transaction;

import com.altug.finance.common.money.Money;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionResponse(
        Long id,
        Long accountId,
        Long categoryId,
        TransactionType type,
        BigDecimal amount,
        LocalDate date,
        String description,
        String note) {

    static TransactionResponse from(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getAccountId(),
                transaction.getCategoryId(),
                transaction.getType(),
                Money.normalize(transaction.getAmount()),
                transaction.getDate(),
                transaction.getDescription(),
                transaction.getNote());
    }
}
