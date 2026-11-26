package com.altug.finance.account;

import java.math.BigDecimal;

/** Balance in the account's own currency, including transactions dated in the future. */
public record BalanceResponse(Long accountId, String currency, BigDecimal balance) {
}
