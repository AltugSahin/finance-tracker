package com.altug.finance.recurring;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class RecurringRuleTests {

    private static final LocalDate TODAY = LocalDate.parse("2026-06-15");

    @Test
    void startsAtTheStartDateEvenIfItIsPast() {
        assertThat(rule("2026-01-31", null).getNextRunDate()).isEqualTo("2026-01-31");
    }

    @Test
    void advancingKeepsTheAnchorDay() {
        RecurringRule rule = rule("2026-01-31", null);

        rule.advance();
        assertThat(rule.getNextRunDate()).isEqualTo("2026-02-28");
        rule.advance();
        assertThat(rule.getNextRunDate()).isEqualTo("2026-03-31");
    }

    @Test
    void hasNoNextRunAfterTheLastOccurrence() {
        RecurringRule rule = rule("2026-01-31", "2026-02-15");

        rule.advance();

        assertThat(rule.getNextRunDate()).isNull();
    }

    @Test
    void editingTheTemplateDoesNotMoveTheNextRun() {
        RecurringRule rule = rule("2026-01-31", null);

        rule.update(request("2026-01-31", 1, null, null, "999"), TODAY);

        assertThat(rule.getNextRunDate()).isEqualTo("2026-01-31");
        assertThat(rule.getAmount()).isEqualByComparingTo("999");
    }

    @Test
    void reschedulingNeverRepeatsAnOccurrenceThatRan() {
        RecurringRule rule = rule("2026-01-31", null);
        rule.advance();
        rule.advance();

        rule.update(request("2026-01-15", 1, null, null, "10"), TODAY);

        // 31 January and 28 February ran; the first new date after the latter is 15 March
        assertThat(rule.getNextRunDate()).isEqualTo("2026-03-15");
    }

    @Test
    void resumingSkipsWhatFellIntoThePause() {
        RecurringRule rule = rule("2026-01-31", null);
        rule.update(request("2026-01-31", 1, null, false, "10"), TODAY);

        // omitting "active" leaves the rule paused
        rule.update(request("2026-01-31", 1, null, null, "10"), TODAY);
        assertThat(rule.isActive()).isFalse();

        rule.update(request("2026-01-31", 1, null, true, "10"), TODAY);
        assertThat(rule.isActive()).isTrue();
        assertThat(rule.getNextRunDate()).isEqualTo("2026-06-30");
    }

    private static RecurringRule rule(String start, String end) {
        return new RecurringRule(1L, request(start, 1, end, null, "10"));
    }

    private static RecurringRuleRequest request(
            String start, int interval, String end, Boolean active, String amount) {
        return new RecurringRuleRequest(1L, null, TransactionType.EXPENSE, new BigDecimal(amount), "Rent",
                Frequency.MONTHLY, interval, LocalDate.parse(start),
                end == null ? null : LocalDate.parse(end), active);
    }
}
