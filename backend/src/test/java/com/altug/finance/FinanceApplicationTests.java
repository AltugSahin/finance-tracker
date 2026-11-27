package com.altug.finance;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;

class FinanceApplicationTests extends AbstractIntegrationTest {

    @Autowired
    private ApplicationContext context;

    @Test
    void hasNoDemoDataSeederWithoutTheDemoProfile() {
        assertThat(context.containsBean("demoDataSeeder")).isFalse();
    }

    @Test
    void healthEndpointReportsApplicationAndDatabaseUp() {
        assertThat(mvc.get().uri("/actuator/health"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.status", status -> assertThat(status).isEqualTo("UP"))
                .hasPathSatisfying("$.components.db.status", status -> assertThat(status).isEqualTo("UP"));
    }
}
