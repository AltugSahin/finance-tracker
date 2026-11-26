package com.altug.finance;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FinanceApplicationTests extends AbstractIntegrationTest {

    @Test
    void healthEndpointReportsApplicationAndDatabaseUp() {
        assertThat(mvc.get().uri("/actuator/health"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.status", status -> assertThat(status).isEqualTo("UP"))
                .hasPathSatisfying("$.components.db.status", status -> assertThat(status).isEqualTo("UP"));
    }
}
