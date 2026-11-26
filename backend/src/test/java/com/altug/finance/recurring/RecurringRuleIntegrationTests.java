package com.altug.finance.recurring;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class RecurringRuleIntegrationTests extends AbstractIntegrationTest {

    private static final String RULES = "/api/v1/recurring";

    private String owner;
    private long account;
    private long category;

    @BeforeEach
    void createAccountAndCategory() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
        account = id(send(HttpMethod.POST, "/api/v1/accounts", owner, """
                {"name": "Bank", "type": "BANK", "currency": "TRY"}
                """));
        category = id(send(HttpMethod.POST, "/api/v1/categories", owner, """
                {"name": "Housing", "type": "EXPENSE"}
                """));
    }

    @Test
    void createsReadsUpdatesAndDeletesARule() {
        MvcTestResult created = send(HttpMethod.POST, RULES, owner, body(account, category, "EXPENSE", ""));
        assertThat(created).hasStatus(201).containsHeader(HttpHeaders.LOCATION);
        String uri = created.getResponse().getHeader(HttpHeaders.LOCATION);
        assertThat(created).bodyJson().isLenientlyEqualTo("""
                {"amount": "1500.00", "interval": 1, "active": true, "nextRunDate": "2026-01-31"}
                """);

        assertThat(send(HttpMethod.GET, RULES, owner, null))
                .bodyJson()
                .extractingPath("$.length()").isEqualTo(1);
        assertThat(send(HttpMethod.PUT, uri, owner,
                body(account, category, "EXPENSE", ", \"interval\": 3, \"active\": false")))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("{\"interval\": 3, \"active\": false}");

        assertThat(send(HttpMethod.DELETE, uri, owner, null)).hasStatus(204);
        assertThat(send(HttpMethod.GET, uri, owner, null)).hasStatus(404);
    }

    @Test
    void validatesInput() {
        for (String extra : new String[] {
                ", \"interval\": 0", ", \"interval\": 366", ", \"endDate\": \"2026-01-30\""}) {
            assertThat(send(HttpMethod.POST, RULES, owner, body(account, null, "EXPENSE", extra)))
                    .as(extra)
                    .hasStatus(400);
        }
        // category of the other direction
        assertThat(send(HttpMethod.POST, RULES, owner, body(account, category, "INCOME", ""))).hasStatus(400);
        assertThat(send(HttpMethod.POST, RULES, owner, body(account, null, "EXPENSE", "")
                .replace("2026-01-31", "1999-01-31"))).hasStatus(400);
        assertThat(send(HttpMethod.POST, RULES, owner, body(account, null, "EXPENSE", "")
                .replace("MONTHLY", "HOURLY"))).hasStatus(400);
        assertThat(send(HttpMethod.POST, RULES, owner, "{}")).hasStatus(400);
    }

    @Test
    void protectsOtherUsersData() throws UnsupportedEncodingException {
        String uri = send(HttpMethod.POST, RULES, owner, body(account, null, "EXPENSE", ""))
                .getResponse().getHeader(HttpHeaders.LOCATION);
        String intruder = newUserAuthorization();

        assertThat(send(HttpMethod.POST, RULES, intruder, body(account, null, "EXPENSE", ""))).hasStatus(400);
        assertThat(send(HttpMethod.GET, uri, intruder, null)).hasStatus(404);
        assertThat(send(HttpMethod.PUT, uri, intruder, body(account, null, "EXPENSE", ""))).hasStatus(404);
        assertThat(send(HttpMethod.DELETE, uri, intruder, null)).hasStatus(404);
        assertThat(send(HttpMethod.GET, RULES, intruder, null))
                .bodyJson()
                .extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    void accountsAndCategoriesUsedByARuleCannotBeDeleted() {
        assertThat(send(HttpMethod.POST, RULES, owner, body(account, category, "EXPENSE", ""))).hasStatus(201);

        assertThat(send(HttpMethod.DELETE, "/api/v1/accounts/" + account, owner, null))
                .hasStatus(409)
                .bodyJson()
                .extractingPath("$.code").isEqualTo("ACCOUNT_HAS_RECURRING_RULES");
        assertThat(send(HttpMethod.DELETE, "/api/v1/categories/" + category, owner, null)).hasStatus(409);
    }

    @Test
    void archivedAccountsAcceptNoNewRules() {
        assertThat(send(HttpMethod.PUT, "/api/v1/accounts/" + account, owner, """
                {"name": "Bank", "type": "BANK", "openingBalance": 0, "archived": true}
                """)).hasStatusOk();

        assertThat(send(HttpMethod.POST, RULES, owner, body(account, null, "EXPENSE", ""))).hasStatus(409);
    }

    private static String body(long accountId, Long categoryId, String type, String extra) {
        return """
                {"accountId": %d, "categoryId": %s, "type": "%s", "amount": 1500, "description": "Rent",
                 "frequency": "MONTHLY", "startDate": "2026-01-31"%s}
                """.formatted(accountId, categoryId, type, extra);
    }

    private static long id(MvcTestResult result) throws UnsupportedEncodingException {
        assertThat(result).hasStatus(201);
        return JsonPath.<Number>read(result.getResponse().getContentAsString(), "$.id").longValue();
    }

    private MvcTestResult send(HttpMethod method, String uri, String authorization, String body) {
        var request = mvc.method(method).uri(uri).header(HttpHeaders.AUTHORIZATION, authorization);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return request.exchange();
    }
}
