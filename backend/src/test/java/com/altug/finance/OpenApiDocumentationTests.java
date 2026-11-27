package com.altug.finance;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class OpenApiDocumentationTests extends AbstractIntegrationTest {

    @Test
    void exposesOpenApiDocument() {
        assertThat(mvc.get().uri("/v3/api-docs"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.info.title",
                        title -> assertThat(title).isEqualTo("Finance Tracker API"));
    }

    @Test
    void documentsTheRecurringRuleFilter() {
        assertThat(mvc.get().uri("/v3/api-docs"))
                .bodyJson()
                .extractingPath("$.paths['/api/v1/transactions'].get.parameters"
                        + "[?(@.name == 'recurringRuleId')].description")
                .asArray()
                .singleElement()
                .asString()
                .contains("recurring rule");
    }

    @Test
    void servesSwaggerUi() {
        assertThat(mvc.get().uri("/swagger-ui/index.html")).hasStatusOk();
    }
}
