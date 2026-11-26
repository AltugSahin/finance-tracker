package com.altug.finance.recurring;

import static com.altug.finance.recurring.Frequency.DAILY;
import static com.altug.finance.recurring.Frequency.MONTHLY;
import static com.altug.finance.recurring.Frequency.WEEKLY;
import static com.altug.finance.recurring.Frequency.YEARLY;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ScheduleTests {

    @Test
    void monthlyFromTheThirtyFirstKeepsItsAnchorDay() {
        assertThat(first(new Schedule(date("2026-01-31"), MONTHLY, 1, null), 6)).containsExactly(
                date("2026-01-31"), date("2026-02-28"), date("2026-03-31"),
                date("2026-04-30"), date("2026-05-31"), date("2026-06-30"));
    }

    @Test
    void monthlyUsesTheTwentyNinthOfFebruaryInALeapYear() {
        assertThat(first(new Schedule(date("2028-01-31"), MONTHLY, 1, null), 3))
                .containsExactly(date("2028-01-31"), date("2028-02-29"), date("2028-03-31"));
    }

    @Test
    void yearlyFromLeapDayFallsBackAndReturns() {
        assertThat(first(new Schedule(date("2028-02-29"), YEARLY, 1, null), 5)).containsExactly(
                date("2028-02-29"), date("2029-02-28"), date("2030-02-28"),
                date("2031-02-28"), date("2032-02-29"));
    }

    @Test
    void supportsLongerIntervals() {
        assertThat(first(new Schedule(date("2026-01-30"), DAILY, 3, null), 3))
                .containsExactly(date("2026-01-30"), date("2026-02-02"), date("2026-02-05"));
        assertThat(first(new Schedule(date("2026-01-05"), WEEKLY, 2, null), 3))
                .containsExactly(date("2026-01-05"), date("2026-01-19"), date("2026-02-02"));
        assertThat(first(new Schedule(date("2025-12-31"), MONTHLY, 2, null), 4)).containsExactly(
                date("2025-12-31"), date("2026-02-28"), date("2026-04-30"), date("2026-06-30"));
        assertThat(first(new Schedule(date("2026-11-30"), MONTHLY, 3, null), 3))
                .containsExactly(date("2026-11-30"), date("2027-02-28"), date("2027-05-30"));
        assertThat(first(new Schedule(date("2028-02-29"), YEARLY, 2, null), 3))
                .containsExactly(date("2028-02-29"), date("2030-02-28"), date("2032-02-29"));
    }

    @Test
    void findsTheNextOccurrenceFarFromTheStart() {
        Schedule monthly = new Schedule(date("2000-01-31"), MONTHLY, 1, null);

        assertThat(monthly.nextOnOrAfter(date("2026-02-01"))).hasValue(date("2026-02-28"));
        assertThat(monthly.nextOnOrAfter(date("2026-02-28"))).hasValue(date("2026-02-28"));
        assertThat(monthly.nextOnOrAfter(date("2026-03-01"))).hasValue(date("2026-03-31"));
        assertThat(monthly.nextOnOrAfter(date("1999-01-01"))).hasValue(date("2000-01-31"));
    }

    @Test
    void stopsAfterTheInclusiveEndDate() {
        Schedule schedule = new Schedule(date("2026-01-31"), MONTHLY, 1, date("2026-02-28"));

        assertThat(schedule.nextOnOrAfter(date("2026-02-01"))).hasValue(date("2026-02-28"));
        assertThat(schedule.nextOnOrAfter(date("2026-03-01"))).isEmpty();
    }

    private static List<LocalDate> first(Schedule schedule, int count) {
        List<LocalDate> dates = new ArrayList<>();
        LocalDate from = schedule.start();
        while (dates.size() < count) {
            LocalDate next = schedule.nextOnOrAfter(from).orElseThrow();
            dates.add(next);
            from = next.plusDays(1);
        }
        return dates;
    }

    private static LocalDate date(String text) {
        return LocalDate.parse(text);
    }
}
