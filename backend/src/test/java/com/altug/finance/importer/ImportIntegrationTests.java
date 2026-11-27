package com.altug.finance.importer;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** All statement content here is invented. */
class ImportIntegrationTests extends AbstractIntegrationTest {

    private static final String HEADER = "Date,Description,Amount\n";
    private static final String TWO_COFFEES = HEADER
            + "2026-01-05,Sample coffee,-45.00\n"
            + "2026-01-05,Sample coffee,-45.00\n"
            + "2026-01-06,Sample salary,1000.00\n";

    private String owner;
    private long account;

    @BeforeEach
    void createAccount() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
        account = createAccount(owner, "Wallet");
    }

    @Test
    void previewShowsRowsAndStoresNothing() {
        assertThat(upload("preview", account, TWO_COFFEES + "not-a-date,Broken,1\n"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.newCount", v -> assertThat(v).isEqualTo(3))
                .hasPathSatisfying("$.duplicateCount", v -> assertThat(v).isEqualTo(0))
                .hasPathSatisfying("$.rows[0].amount", v -> assertThat(v).isEqualTo("45.00"))
                .hasPathSatisfying("$.errors[0].row", v -> assertThat(v).isEqualTo(5))
                .hasPathSatisfying("$.errors[0].code", v -> assertThat(v).isEqualTo("INVALID_DATE"));

        assertThat(transactionCount()).isZero();
    }

    @Test
    void keepsBothOfTwoIdenticalRows() {
        assertThat(upload("commit", account, TWO_COFFEES))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.imported", v -> assertThat(v).isEqualTo(3))
                .hasPathSatisfying("$.skipped", v -> assertThat(v).isEqualTo(0));

        assertThat(get("/api/v1/transactions?q=coffee"))
                .bodyJson()
                .extractingPath("$.totalItems").isEqualTo(2);
    }

    @Test
    void importingTheSameFileAgainAddsNothing() {
        assertThat(upload("commit", account, TWO_COFFEES)).hasStatusOk();

        assertThat(upload("preview", account, TWO_COFFEES))
                .bodyJson()
                .hasPathSatisfying("$.newCount", v -> assertThat(v).isEqualTo(0))
                .hasPathSatisfying("$.rows[*].duplicate",
                        v -> assertThat(v).asArray().containsExactly(true, true, true));
        assertThat(upload("commit", account, TWO_COFFEES))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"batchId": null, "imported": 0, "skipped": 3}
                        """);

        assertThat(transactionCount()).isEqualTo(3);
        assertThat(get("/api/v1/imports")).bodyJson().extractingPath("$.length()").isEqualTo(1);
    }

    @Test
    void aLaterOverlappingStatementAddsOnlyTheMissingRows() {
        assertThat(upload("commit", account, HEADER + "2026-01-05,Sample coffee,-45.00\n")).hasStatusOk();

        // contains the already imported coffee, a second identical one and a salary
        assertThat(upload("commit", account, TWO_COFFEES))
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"imported": 2, "skipped": 1}
                        """);
        assertThat(transactionCount()).isEqualTo(3);
    }

    @Test
    void theSameFileCanBeImportedIntoAnotherAccount() throws UnsupportedEncodingException {
        long other = createAccount(owner, "Bank");
        assertThat(upload("commit", account, TWO_COFFEES)).hasStatusOk();

        assertThat(upload("commit", other, TWO_COFFEES))
                .bodyJson()
                .extractingPath("$.imported").isEqualTo(3);
    }

    @Test
    void undoingABatchDeletesOnlyItsTransactions() throws UnsupportedEncodingException {
        assertThat(post("/api/v1/transactions", """
                {"accountId": %d, "type": "EXPENSE", "amount": 1, "date": "2026-01-01",
                 "description": "Entered by hand"}
                """.formatted(account))).hasStatus(201);
        long first = batchId(upload("commit", account, HEADER + "2026-01-02,First batch,-10\n"));
        long second = batchId(upload("commit", account, TWO_COFFEES));
        assertThat(transactionCount()).isEqualTo(5);

        assertThat(delete("/api/v1/imports/" + second)).hasStatus(204);

        assertThat(get("/api/v1/transactions"))
                .bodyJson()
                .extractingPath("$.items[*].description").asArray()
                .containsExactlyInAnyOrder("Entered by hand", "First batch");
        assertThat(get("/api/v1/imports"))
                .bodyJson()
                .extractingPath("$[*].id").asArray().containsExactly((int) first);
        // once undone, the file can be imported again
        assertThat(upload("commit", account, TWO_COFFEES))
                .bodyJson()
                .extractingPath("$.imported").isEqualTo(3);
        assertThat(delete("/api/v1/imports/" + second)).hasStatus(404);
    }

    @Test
    void movingAnImportedTransactionOntoItsTwinDoesNotFail() throws UnsupportedEncodingException {
        long other = createAccount(owner, "Bank");
        String file = HEADER + "2026-01-02,Sample fee,-10\n";
        assertThat(upload("commit", account, file)).hasStatusOk();
        assertThat(upload("commit", other, file)).hasStatusOk();
        List<Integer> ids = JsonPath.read(
                get("/api/v1/transactions?accountId=" + account).getResponse().getContentAsString(),
                "$.items[*].id");

        assertThat(mvc.put().uri("/api/v1/transactions/" + ids.get(0))
                .header(HttpHeaders.AUTHORIZATION, owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"accountId": %d, "type": "EXPENSE", "amount": 10, "date": "2026-01-02"}
                        """.formatted(other)))
                .hasStatusOk();
    }

    @Test
    void anAccountEmptiedAfterAnImportCanBeDeleted() throws UnsupportedEncodingException {
        assertThat(upload("commit", account, HEADER + "2026-01-02,Sample fee,-10\n")).hasStatusOk();
        List<Integer> ids = JsonPath.read(
                get("/api/v1/transactions").getResponse().getContentAsString(), "$.items[*].id");
        assertThat(delete("/api/v1/transactions/" + ids.get(0))).hasStatus(204);

        assertThat(delete("/api/v1/accounts/" + account)).hasStatus(204);
    }

    @Test
    void protectsOtherUsersData() throws UnsupportedEncodingException {
        long batch = batchId(upload("commit", account, TWO_COFFEES));
        String intruder = newUserAuthorization();

        assertThat(upload(intruder, "preview", account, "generic-en", TWO_COFFEES)).hasStatus(400);
        assertThat(upload(intruder, "commit", account, "generic-en", TWO_COFFEES)).hasStatus(400);
        assertThat(mvc.delete().uri("/api/v1/imports/" + batch).header(HttpHeaders.AUTHORIZATION, intruder))
                .hasStatus(404);
        assertThat(mvc.get().uri("/api/v1/imports").header(HttpHeaders.AUTHORIZATION, intruder))
                .bodyJson()
                .extractingPath("$.length()").isEqualTo(0);
        assertThat(transactionCount()).isEqualTo(3);
    }

    @Test
    void rejectsArchivedAccountsUnknownProfilesAndUnreadableFiles() {
        assertThat(upload(owner, "preview", account, "nope", TWO_COFFEES)).hasStatus(400);
        assertThat(upload("commit", account, "just some text\n"))
                .hasStatus(400)
                .bodyJson()
                .extractingPath("$.code").isEqualTo("NO_HEADER_ROW");
        assertThat(get("/api/v1/imports/profiles"))
                .bodyJson()
                .extractingPath("$").asArray().containsExactly("generic-en", "generic-tr");

        assertThat(mvc.put().uri("/api/v1/accounts/" + account)
                .header(HttpHeaders.AUTHORIZATION, owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Wallet", "type": "CASH", "openingBalance": 0, "archived": true}
                        """))
                .hasStatusOk();
        assertThat(upload("commit", account, TWO_COFFEES)).hasStatus(409);
        assertThat(transactionCount()).isZero();
    }

    private MvcTestResult upload(String action, long accountId, String csv) {
        return upload(owner, action, accountId, "generic-en", csv);
    }

    private MvcTestResult upload(
            String authorization, String action, long accountId, String profile, String csv) {
        return mvc.post().uri("/api/v1/imports/" + action)
                .multipart()
                .file("file", csv.getBytes(StandardCharsets.UTF_8))
                .param("accountId", String.valueOf(accountId))
                .param("profile", profile)
                .header(HttpHeaders.AUTHORIZATION, authorization)
                .exchange();
    }

    private MvcTestResult get(String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, owner).exchange();
    }

    private MvcTestResult delete(String uri) {
        return mvc.delete().uri(uri).header(HttpHeaders.AUTHORIZATION, owner).exchange();
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private int transactionCount() {
        try {
            return JsonPath.read(
                    get("/api/v1/transactions").getResponse().getContentAsString(), "$.totalItems");
        } catch (UnsupportedEncodingException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private long createAccount(String authorization, String name) throws UnsupportedEncodingException {
        MvcTestResult result = mvc.post().uri("/api/v1/accounts")
                .header(HttpHeaders.AUTHORIZATION, authorization)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "%s", "type": "CASH", "currency": "TRY"}
                        """.formatted(name))
                .exchange();
        assertThat(result).hasStatus(201);
        return JsonPath.<Number>read(result.getResponse().getContentAsString(), "$.id").longValue();
    }

    private static long batchId(MvcTestResult result) throws UnsupportedEncodingException {
        assertThat(result).hasStatusOk();
        return JsonPath.<Number>read(result.getResponse().getContentAsString(), "$.batchId").longValue();
    }
}
