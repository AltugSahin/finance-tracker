package com.altug.finance.recurring;

import java.time.LocalDate;
import java.util.Optional;

/**
 * The dates of a repeating rule. Every occurrence is computed from the start date, never from the
 * previous occurrence, so the start day stays the anchor: monthly from 31 January gives 28 (or 29)
 * February and then 31 March again.
 *
 * @param end last day on which an occurrence is allowed, or null
 */
record Schedule(LocalDate start, Frequency frequency, int interval, LocalDate end) {

    Schedule {
        if (interval < 1) {
            throw new IllegalArgumentException("interval must be positive");
        }
    }

    /** The first occurrence on or after {@code date}, unless the schedule has ended by then. */
    Optional<LocalDate> nextOnOrAfter(LocalDate date) {
        // Start one step early: month ends make the estimate imprecise
        long index = date.isAfter(start) ? Math.max(0, frequency.between(start, date) / interval - 1) : 0;
        LocalDate occurrence = occurrence(index);
        while (occurrence.isBefore(date)) {
            occurrence = occurrence(++index);
        }
        return end != null && occurrence.isAfter(end) ? Optional.empty() : Optional.of(occurrence);
    }

    private LocalDate occurrence(long index) {
        return frequency.add(start, index * interval);
    }
}
