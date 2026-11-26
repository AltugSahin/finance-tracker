package com.altug.finance.account;

import com.altug.finance.common.money.Money;
import com.altug.finance.common.validation.CurrencyCode;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Locale;

/** The opening balance may be negative (for example a credit card) and defaults to zero. */
public record CreateAccountRequest(
        @NotBlank @Size(max = 100) String name,
        @NotNull AccountType type,
        @NotNull @CurrencyCode String currency,
        @Digits(integer = Money.INTEGER_DIGITS, fraction = Money.SCALE) BigDecimal openingBalance) {

    public CreateAccountRequest {
        name = name == null ? null : name.strip();
        currency = currency == null ? null : currency.strip().toUpperCase(Locale.ROOT);
        openingBalance = openingBalance == null ? BigDecimal.ZERO : openingBalance;
    }
}
