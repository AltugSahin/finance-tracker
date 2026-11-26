package com.altug.finance.account;

import com.altug.finance.common.money.Money;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Full replacement of the editable fields. The currency cannot be changed. */
public record UpdateAccountRequest(
        @NotBlank @Size(max = 100) String name,
        @NotNull AccountType type,
        @NotNull @Digits(integer = Money.INTEGER_DIGITS, fraction = Money.SCALE) BigDecimal openingBalance,
        @NotNull Boolean archived) {

    public UpdateAccountRequest {
        name = name == null ? null : name.strip();
    }
}
