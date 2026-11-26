package com.altug.finance.account;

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

class AccountIntegrationTests extends AbstractIntegrationTest {

    private static final String ACCOUNTS = "/api/v1/accounts";

    private String owner;

    @BeforeEach
    void createUser() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
    }

    @Test
    void createsReadsUpdatesAndDeletesAnAccount() throws UnsupportedEncodingException {
        MvcTestResult created = create(owner, "Salary", "TRY", "\"1234567890123.45\"");
        assertThat(created).hasStatus(201).containsHeader(HttpHeaders.LOCATION);
        String uri = created.getResponse().getHeader(HttpHeaders.LOCATION);

        assertThat(send(HttpMethod.GET, uri, owner, null))
                .hasStatusOk()
                .bodyJson()
                // a string with two decimals, with no precision lost
                .extractingPath("$.openingBalance").isEqualTo("1234567890123.45");

        assertThat(send(HttpMethod.PUT, uri, owner, """
                {"name": "Main", "type": "SAVINGS", "openingBalance": -10.5, "archived": true,
                 "currency": "USD"}
                """))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"name": "Main", "type": "SAVINGS", "openingBalance": "-10.50",
                         "archived": true, "currency": "TRY"}
                        """);

        assertThat(send(HttpMethod.DELETE, uri, owner, null)).hasStatus(204);
        assertThat(send(HttpMethod.GET, uri, owner, null)).hasStatus(404);
    }

    @Test
    void listsOnlyOwnAccountsOrderedByName() throws UnsupportedEncodingException {
        create(owner, "Wallet", "TRY", "0");
        create(owner, "Dollars", "usd", "0");
        create(newUserAuthorization(), "Someone else's", "TRY", "0");

        assertThat(send(HttpMethod.GET, ACCOUNTS, owner, null))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$[*].name").asArray().containsExactly("Dollars", "Wallet");
    }

    @Test
    void anotherUsersAccountLooksMissing() throws UnsupportedEncodingException {
        MvcTestResult created = create(owner, "Private", "TRY", "5");
        String uri = created.getResponse().getHeader(HttpHeaders.LOCATION);
        String intruder = newUserAuthorization();

        assertThat(send(HttpMethod.GET, uri, intruder, null)).hasStatus(404);
        assertThat(send(HttpMethod.PUT, uri, intruder, """
                {"name": "Taken", "type": "CASH", "openingBalance": 0, "archived": false}
                """)).hasStatus(404);
        assertThat(send(HttpMethod.DELETE, uri, intruder, null)).hasStatus(404);

        assertThat(send(HttpMethod.GET, uri, owner, null))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.name").isEqualTo("Private");
    }

    @Test
    void duplicateNameIsAConflictOnlyForTheSameUser() throws UnsupportedEncodingException {
        assertThat(create(owner, "Wallet", "TRY", "0")).hasStatus(201);
        assertThat(create(owner, "Wallet", "USD", "0")).hasStatus(409);
        assertThat(create(newUserAuthorization(), "Wallet", "TRY", "0")).hasStatus(201);

        MvcTestResult other = create(owner, "Bank", "TRY", "0");
        String uri = JsonPath.read(other.getResponse().getContentAsString(), "$.id").toString();
        assertThat(send(HttpMethod.PUT, ACCOUNTS + "/" + uri, owner, """
                {"name": "Wallet", "type": "BANK", "openingBalance": 0, "archived": false}
                """)).hasStatus(409);
    }

    @Test
    void rejectsInvalidInput() {
        assertThat(create(owner, "A", "XYZ", "0"))
                .hasStatus(400)
                .bodyJson()
                .extractingPath("$.errors[0].field").isEqualTo("currency");
        assertThat(create(owner, "B", "TRY", "1.005")).hasStatus(400);
        assertThat(create(owner, " ", "TRY", "0")).hasStatus(400);
        assertThat(send(HttpMethod.POST, ACCOUNTS, owner, """
                {"name": "C", "type": "PIGGY_BANK", "currency": "TRY"}
                """)).hasStatus(400);
    }

    @Test
    void requiresAuthentication() {
        assertThat(mvc.get().uri(ACCOUNTS)).hasStatus(401);
    }

    private MvcTestResult create(String authorization, String name, String currency, String balance) {
        return send(HttpMethod.POST, ACCOUNTS, authorization, """
                {"name": "%s", "type": "BANK", "currency": "%s", "openingBalance": %s}
                """.formatted(name, currency, balance));
    }

    private MvcTestResult send(HttpMethod method, String uri, String authorization, String body) {
        var request = mvc.method(method).uri(uri).header(HttpHeaders.AUTHORIZATION, authorization);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return request.exchange();
    }
}
