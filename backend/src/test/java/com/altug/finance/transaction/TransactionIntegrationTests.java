package com.altug.finance.transaction;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class TransactionIntegrationTests extends AbstractIntegrationTest {

    private static final String TRANSACTIONS = "/api/v1/transactions";
    private static final String ACCOUNTS = "/api/v1/accounts";
    private static final String CATEGORIES = "/api/v1/categories";

    @Autowired
    private TransactionRepository transactions;

    private String owner;
    private long account;
    private long groceries;
    private long salary;

    @BeforeEach
    void createUserWithAccountAndCategories() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
        account = createAccount(owner, "Wallet");
        groceries = createCategory(owner, "Food", "EXPENSE");
        salary = createCategory(owner, "Wage", "INCOME");
    }

    @Test
    void createsReadsUpdatesAndDeletesATransaction() throws UnsupportedEncodingException {
        MvcTestResult created = create(owner, account, groceries, "EXPENSE", "\"12.3\"");
        assertThat(created).hasStatus(201).containsHeader(HttpHeaders.LOCATION);
        String uri = created.getResponse().getHeader(HttpHeaders.LOCATION);

        assertThat(send(HttpMethod.GET, uri, owner, null))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"amount": "12.30", "type": "EXPENSE", "date": "2026-01-31"}
                        """);
        long id = id(created);
        assertThat(transactions.findById(id).orElseThrow().getAmount())
                .isEqualByComparingTo(new BigDecimal("12.30"));

        assertThat(send(HttpMethod.PUT, uri, owner, body(account, salary, "INCOME", "99.99")))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.amount").isEqualTo("99.99");

        assertThat(send(HttpMethod.DELETE, uri, owner, null)).hasStatus(204);
        assertThat(send(HttpMethod.GET, uri, owner, null)).hasStatus(404);
    }

    @Test
    void categoryIsOptional() {
        assertThat(create(owner, account, null, "EXPENSE", "1")).hasStatus(201);
    }

    @Test
    void rejectsInvalidAmountsAndMissingFields() {
        for (String amount : new String[] {"0", "-5", "1.005", "null", "1234567890123456"}) {
            assertThat(create(owner, account, groceries, "EXPENSE", amount))
                    .as("amount %s", amount)
                    .hasStatus(400);
        }
        assertThat(send(HttpMethod.POST, TRANSACTIONS, owner, "{}")).hasStatus(400);
    }

    @Test
    void categoryTypeMustMatchTheTransactionType() {
        assertThat(create(owner, account, salary, "EXPENSE", "10")).hasStatus(400);
        assertThat(create(owner, account, groceries, "INCOME", "10")).hasStatus(400);
    }

    @Test
    void cannotUseOrSeeAnotherUsersData() throws UnsupportedEncodingException {
        String uri = create(owner, account, groceries, "EXPENSE", "10")
                .getResponse().getHeader(HttpHeaders.LOCATION);
        String intruder = newUserAuthorization();
        long intruderAccount = createAccount(intruder, "Mine");

        assertThat(create(intruder, account, null, "EXPENSE", "1")).hasStatus(400);
        assertThat(create(intruder, intruderAccount, groceries, "EXPENSE", "1")).hasStatus(400);
        assertThat(send(HttpMethod.GET, uri, intruder, null)).hasStatus(404);
        assertThat(send(HttpMethod.PUT, uri, intruder, body(intruderAccount, null, "EXPENSE", "1")))
                .hasStatus(404);
        assertThat(send(HttpMethod.DELETE, uri, intruder, null)).hasStatus(404);
    }

    @Test
    void accountWithTransactionsCannotBeDeletedButCanBeArchived() throws UnsupportedEncodingException {
        String transaction = create(owner, account, groceries, "EXPENSE", "10")
                .getResponse().getHeader(HttpHeaders.LOCATION);

        MvcTestResult delete = send(HttpMethod.DELETE, ACCOUNTS + "/" + account, owner, null);
        assertThat(delete)
                .hasStatus(409)
                .bodyJson()
                .extractingPath("$.code").isEqualTo("ACCOUNT_HAS_TRANSACTIONS");
        assertThat(delete).bodyJson()
                .extractingPath("$.detail").asString().contains("You can archive the account instead.");

        assertThat(archive(account, true)).hasStatusOk();
        assertThat(create(owner, account, groceries, "EXPENSE", "10"))
                .hasStatus(409)
                .bodyJson()
                .extractingPath("$.code").isEqualTo("ACCOUNT_ARCHIVED");
        // existing entries stay editable
        assertThat(send(HttpMethod.PUT, transaction, owner, body(account, groceries, "EXPENSE", "11")))
                .hasStatusOk();

        assertThat(archive(account, false)).hasStatusOk();
        assertThat(create(owner, account, groceries, "EXPENSE", "10")).hasStatus(201);
    }

    @Test
    void cannotMoveATransactionIntoAnArchivedAccount() throws UnsupportedEncodingException {
        long old = createAccount(owner, "Old");
        assertThat(archive(old, true)).hasStatusOk();
        String uri = create(owner, account, null, "EXPENSE", "10")
                .getResponse().getHeader(HttpHeaders.LOCATION);

        assertThat(send(HttpMethod.PUT, uri, owner, body(old, null, "EXPENSE", "10"))).hasStatus(409);
    }

    @Test
    void categoryInUseCannotBeDeleted() {
        assertThat(create(owner, account, groceries, "EXPENSE", "10")).hasStatus(201);

        assertThat(send(HttpMethod.DELETE, CATEGORIES + "/" + groceries, owner, null)).hasStatus(409);
        assertThat(send(HttpMethod.DELETE, CATEGORIES + "/" + salary, owner, null)).hasStatus(204);
    }

    private long createAccount(String authorization, String name) throws UnsupportedEncodingException {
        return id(send(HttpMethod.POST, ACCOUNTS, authorization, """
                {"name": "%s", "type": "CASH", "currency": "TRY"}
                """.formatted(name)));
    }

    private long createCategory(String authorization, String name, String type)
            throws UnsupportedEncodingException {
        return id(send(HttpMethod.POST, CATEGORIES, authorization, """
                {"name": "%s", "type": "%s"}
                """.formatted(name, type)));
    }

    private MvcTestResult archive(long id, boolean archived) {
        return send(HttpMethod.PUT, ACCOUNTS + "/" + id, owner, """
                {"name": "Account %d", "type": "CASH", "openingBalance": 0, "archived": %b}
                """.formatted(id, archived));
    }

    private MvcTestResult create(
            String authorization, long accountId, Long categoryId, String type, String amount) {
        return send(HttpMethod.POST, TRANSACTIONS, authorization, body(accountId, categoryId, type, amount));
    }

    private static String body(long accountId, Long categoryId, String type, String amount) {
        return """
                {"accountId": %d, "categoryId": %s, "type": "%s", "amount": %s, "date": "2026-01-31"}
                """.formatted(accountId, categoryId, type, amount);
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
