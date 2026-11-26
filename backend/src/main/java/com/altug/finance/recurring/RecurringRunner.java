package com.altug.finance.recurring;

import java.time.Clock;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Processes every due rule, each in its own database transaction. */
@Component
public class RecurringRunner {

    private static final Logger log = LoggerFactory.getLogger(RecurringRunner.class);

    private final RecurringRuleRepository rules;
    private final RecurringGenerator generator;
    private final Clock clock;

    RecurringRunner(RecurringRuleRepository rules, RecurringGenerator generator, Clock clock) {
        this.rules = rules;
        this.generator = generator;
        this.clock = clock;
    }

    public int runDueRules() {
        int created = 0;
        for (Long ruleId : rules.findDueIds(LocalDate.now(clock))) {
            try {
                created += generator.generate(ruleId);
            } catch (RuntimeException ex) {
                // One broken rule must not block the others
                log.error("Recurring rule {} could not be processed", ruleId, ex);
            }
        }
        if (created > 0) {
            log.info("Created {} recurring transactions", created);
        }
        return created;
    }
}
