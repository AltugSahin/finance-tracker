package com.altug.finance.common.money;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {

    /** Decimal places accepted from clients and returned to them. */
    public static final int SCALE = 2;

    /** Digits before the decimal point; matches NUMERIC(19,4). */
    public static final int INTEGER_DIGITS = 15;

    private Money() {
    }

    /** Fails instead of rounding if the value has significant digits beyond {@link #SCALE}. */
    public static BigDecimal normalize(BigDecimal amount) {
        return amount.setScale(SCALE, RoundingMode.UNNECESSARY);
    }
}
