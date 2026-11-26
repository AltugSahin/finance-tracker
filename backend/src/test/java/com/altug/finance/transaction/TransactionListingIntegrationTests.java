package com.altug.finance.transaction;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class TransactionListingIntegrationTests extends AbstractIntegrationTest {

    private static final String TRANSACTIONS = "/api/v1/transactions";

    private String owner;

    @BeforeEach
    void createThreeTransactions() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
        String account = post("/api/v1/accounts", """
                {"name": "Wallet", "type": "CASH", "currency": "TRY"}
                """).getResponse().getContentAsString();
        long accountId = JsonPath.<Number>read(account, "$.id").longValue();
        for (String[] row : new String[][] {
                {"30", "2026-01-01"}, {"10", "2026-01-03"}, {"20", "2026-01-02"}}) {
            assertThat(post(TRANSACTIONS, """
                    {"accountId": %d, "type": "EXPENSE", "amount": %s, "date": "%s"}
                    """.formatted(accountId, row[0], row[1]))).hasStatus(201);
        }
    }

    @Test
    void listsNewestFirstByDefault() {
        assertThat(list(""))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.items[*].date", dates -> assertThat(dates).asArray()
                        .containsExactly("2026-01-03", "2026-01-02", "2026-01-01"))
                .hasPathSatisfying("$.totalItems", total -> assertThat(total).isEqualTo(3))
                .hasPathSatisfying("$.size", size -> assertThat(size).isEqualTo(20));
    }

    @Test
    void sortsAndPages() {
        assertThat(list("?sort=amount,asc&size=2&page=1"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.items[*].amount",
                        amounts -> assertThat(amounts).asArray().containsExactly("30.00"))
                .hasPathSatisfying("$.page", page -> assertThat(page).isEqualTo(1))
                .hasPathSatisfying("$.totalPages", pages -> assertThat(pages).isEqualTo(2));
    }

    @Test
    void filtersByQueryParameters() {
        assertThat(list("?from=2026-01-02&to=2026-01-02&type=EXPENSE"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.items[*].amount").asArray().containsExactly("20.00");
    }

    @Test
    void capsThePageSize() {
        assertThat(list("?size=100000"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.size").isEqualTo(100);
    }

    @Test
    void rejectsInvalidParameters() {
        assertThat(list("?sort=userId")).hasStatus(400);
        assertThat(list("?sort=nonsense,desc")).hasStatus(400);
        assertThat(list("?from=2026-02-01&to=2026-01-01")).hasStatus(400);
        assertThat(list("?from=01.01.2026")).hasStatus(400);
        assertThat(list("?type=NOPE")).hasStatus(400);
        assertThat(list("?accountId=abc")).hasStatus(400);
    }

    @Test
    void showsNothingFromOtherUsers() throws UnsupportedEncodingException {
        assertThat(mvc.get().uri(TRANSACTIONS)
                .header(HttpHeaders.AUTHORIZATION, newUserAuthorization()))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.totalItems").isEqualTo(0);
    }

    private MvcTestResult list(String query) {
        return mvc.get().uri(TRANSACTIONS + query).header(HttpHeaders.AUTHORIZATION, owner).exchange();
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }
}
