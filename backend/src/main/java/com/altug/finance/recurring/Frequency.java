package com.altug.finance.recurring;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public enum Frequency {
    DAILY(ChronoUnit.DAYS),
    WEEKLY(ChronoUnit.WEEKS),
    MONTHLY(ChronoUnit.MONTHS),
    YEARLY(ChronoUnit.YEARS);

    private final ChronoUnit unit;

    Frequency(ChronoUnit unit) {
        this.unit = unit;
    }

    LocalDate add(LocalDate date, long amount) {
        return date.plus(amount, unit);
    }

    long between(LocalDate from, LocalDate to) {
        return unit.between(from, to);
    }
}
