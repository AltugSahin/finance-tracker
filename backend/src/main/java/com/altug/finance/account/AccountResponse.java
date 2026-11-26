package com.altug.finance.account;

import com.altug.finance.common.money.Money;
import java.math.BigDecimal;

public record AccountResponse(
        Long id,
        String name,
        AccountType type,
        String currency,
        BigDecimal openingBalance,
        boolean archived) {

    static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getName(),
                account.getType(),
                account.getCurrency(),
                Money.normalize(account.getOpeningBalance()),
                account.isArchived());
    }
}
