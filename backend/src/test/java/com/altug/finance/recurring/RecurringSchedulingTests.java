package com.altug.finance.recurring;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.TestcontainersConfiguration;
import java.time.Clock;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;

/** Starts with scheduling switched on, which also validates the cron expression and zone. */
@SpringBootTest(properties = "app.recurring.scheduling-enabled=true")
@Import(TestcontainersConfiguration.class)
class RecurringSchedulingTests {

    @Autowired
    private ApplicationContext context;

    @Autowired
    private Clock clock;

    @Test
    void schedulesTheGeneratorInTheIstanbulZoneByDefault() {
        assertThat(context.getBeansOfType(RecurringSchedulingConfig.class)).hasSize(1);
        assertThat(clock.getZone()).isEqualTo(ZoneId.of("Europe/Istanbul"));
    }
}
