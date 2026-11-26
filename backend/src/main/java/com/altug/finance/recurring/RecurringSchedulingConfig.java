package com.altug.finance.recurring;

import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnBooleanProperty("app.recurring.scheduling-enabled")
class RecurringSchedulingConfig {

    private final RecurringRunner runner;

    RecurringSchedulingConfig(RecurringRunner runner) {
        this.runner = runner;
    }

    /** A personal installation is not always running, so also catch up at startup. */
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "${app.recurring.cron}", zone = "${app.time-zone}")
    void createDueTransactions() {
        runner.runDueRules();
    }
}
