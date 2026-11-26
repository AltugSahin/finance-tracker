package com.altug.finance.report;

import com.altug.finance.common.error.BadRequestException;
import java.time.LocalDate;

/** Inclusive date range; a missing bound is open-ended. */
record Period(LocalDate from, LocalDate to) {

    private static final LocalDate EARLIEST = LocalDate.of(1, 1, 1);
    private static final LocalDate LATEST = LocalDate.of(9999, 12, 31);

    static Period of(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("\"from\" must not be after \"to\".");
        }
        return new Period(from == null ? EARLIEST : from, to == null ? LATEST : to);
    }

    static Period ofYear(int year) {
        if (year < 1 || year > 9999) {
            throw new BadRequestException("\"year\" must be between 1 and 9999.");
        }
        return new Period(LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
    }
}
