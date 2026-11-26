package com.altug.finance.account;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class AccountBalanceIntegrationTests extends AbstractIntegrationTest {

    private String owner;

    @BeforeEach
    void createUser() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
    }

    @Test
    void emptyAccountHasItsOpeningBalance() throws UnsupportedEncodingException {
        long account = createAccount("Wallet", "USD", "250.75");

        assertThat(balance(account, owner))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"accountId": %d, "currency": "USD", "balance": "250.75"}
                        """.formatted(account));
    }

    @Test
    void addsIncomeAndSubtractsExpensesOfThatAccountOnly() throws UnsupportedEncodingException {
        long account = createAccount("Wallet", "TRY", "100");
        long other = createAccount("Bank", "TRY", "0");
        // 0.10 + 0.20 would not be exact with floating point
        add(account, "INCOME", "0.10");
        add(account, "INCOME", "0.20");
        add(account, "EXPENSE", "500.55");
        add(other, "INCOME", "9999");

        assertThat(balance(account, owner))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.balance").isEqualTo("-400.25");
    }

    @Test
    void anotherUsersAccountLooksMissing() throws UnsupportedEncodingException {
        long account = createAccount("Wallet", "TRY", "100");

        assertThat(balance(account, newUserAuthorization())).hasStatus(404);
    }

    private long createAccount(String name, String currency, String openingBalance)
            throws UnsupportedEncodingException {
        MvcTestResult result = post("/api/v1/accounts", """
                {"name": "%s", "type": "CASH", "currency": "%s", "openingBalance": %s}
                """.formatted(name, currency, openingBalance));
        assertThat(result).hasStatus(201);
        return JsonPath.<Number>read(result.getResponse().getContentAsString(), "$.id").longValue();
    }

    private void add(long account, String type, String amount) {
        assertThat(post("/api/v1/transactions", """
                {"accountId": %d, "type": "%s", "amount": %s, "date": "2026-01-15"}
                """.formatted(account, type, amount))).hasStatus(201);
    }

    private MvcTestResult balance(long account, String authorization) {
        return mvc.get().uri("/api/v1/accounts/" + account + "/balance")
                .header(HttpHeaders.AUTHORIZATION, authorization)
                .exchange();
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }
}
