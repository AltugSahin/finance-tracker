package com.altug.finance.report;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class ReportIntegrationTests extends AbstractIntegrationTest {

    private String owner;
    private long lira;
    private long dollar;
    private long car;
    private long fuel;
    private long food;
    private long wage;

    @BeforeEach
    void createFixture() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
        lira = account(owner, "Lira", "TRY");
        dollar = account(owner, "Dollar", "USD");
        car = category("Car", "EXPENSE", null);
        fuel = category("Fuel", "EXPENSE", car);
        food = category("Food", "EXPENSE", null);
        wage = category("Wage", "INCOME", null);

        add(lira, wage, "INCOME", "1000.00", "2026-01-01");
        add(lira, car, "EXPENSE", "100.00", "2026-01-31");
        add(lira, fuel, "EXPENSE", "200.00", "2026-02-01");
        add(lira, food, "EXPENSE", "100.00", "2026-02-28");
        add(lira, null, "EXPENSE", "0.50", "2026-03-15");
        add(dollar, wage, "INCOME", "70.00", "2026-01-10");
        add(dollar, food, "EXPENSE", "30.00", "2026-01-31");
        // outside the year used by the tests
        add(lira, food, "EXPENSE", "5000.00", "2025-12-31");
        add(lira, food, "EXPENSE", "7000.00", "2027-01-01");

        // another user's data must never show up
        String other = newUserAuthorization();
        long theirs = account(other, "Theirs", "TRY");
        assertThat(post(other, "/api/v1/transactions", """
                {"accountId": %d, "type": "EXPENSE", "amount": 999, "date": "2026-01-15"}
                """.formatted(theirs))).hasStatus(201);
    }

    @Test
    void summaryKeepsCurrenciesApart() {
        assertThat(report("summary?from=2026-01-01&to=2026-12-31"))
                .hasStatusOk()
                .bodyJson()
                .isStrictlyEqualTo("""
                        [
                          {"currency": "TRY", "income": "1000.00", "expense": "400.50", "net": "599.50"},
                          {"currency": "USD", "income": "70.00", "expense": "30.00", "net": "40.00"}
                        ]
                        """);
    }

    @Test
    void accountOrCurrencyFilterGivesASingleGroup() {
        String usd = """
                [{"currency": "USD", "income": "70.00", "expense": "30.00", "net": "40.00"}]
                """;
        assertThat(report("summary?accountId=" + dollar)).bodyJson().isStrictlyEqualTo(usd);
        assertThat(report("summary?currency=usd")).bodyJson().isStrictlyEqualTo(usd);
        assertThat(report("summary?currency=USD&accountId=" + lira)).bodyJson().isStrictlyEqualTo("[]");
    }

    @Test
    void summaryTakesTheListingCriteria() throws UnsupportedEncodingException {
        // type
        assertThat(report("summary?currency=TRY&type=INCOME&from=2026-01-01&to=2026-12-31"))
                .bodyJson()
                .isStrictlyEqualTo("""
                        [{"currency": "TRY", "income": "1000.00", "expense": "0.00", "net": "1000.00"}]
                        """);
        // text of a description or note, Turkish aware; each currency stays listed
        assertThat(post(owner, "/api/v1/transactions", """
                {"accountId": %d, "type": "EXPENSE", "amount": 12.5, "date": "2026-04-01",
                 "note": "IŞIK kafe"}
                """.formatted(lira))).hasStatus(201);
        assertThat(report("summary?q=ışık"))
                .bodyJson()
                .isStrictlyEqualTo("""
                        [
                          {"currency": "TRY", "income": "0.00", "expense": "12.50", "net": "-12.50"},
                          {"currency": "USD", "income": "0.00", "expense": "0.00", "net": "0.00"}
                        ]
                        """);
        // what a recurring rule created
        MvcTestResult rule = post(owner, "/api/v1/recurring", """
                {"accountId": %d, "type": "EXPENSE", "amount": 40, "frequency": "MONTHLY",
                 "startDate": "2026-01-31", "endDate": "2026-02-28"}
                """.formatted(dollar));
        long ruleId = JsonPath.<Number>read(rule.getResponse().getContentAsString(), "$.id").longValue();
        assertThat(post(owner, "/api/v1/recurring/" + ruleId + "/run", "")).hasStatusOk();
        assertThat(report("summary?currency=USD&recurringRuleId=" + ruleId))
                .bodyJson()
                .isStrictlyEqualTo("""
                        [{"currency": "USD", "income": "0.00", "expense": "80.00", "net": "-80.00"}]
                        """);
        // another user's rule id finds nothing
        assertThat(mvc.get().uri("/api/v1/reports/summary?recurringRuleId=" + ruleId)
                .header(HttpHeaders.AUTHORIZATION, newUserAuthorization()))
                .hasStatusOk()
                .bodyJson()
                .isStrictlyEqualTo("[]");
        assertThat(report("summary?type=NOPE")).hasStatus(400);
    }

    @Test
    void monthlyHasTwelveMonthsWithCorrectBoundaries() {
        assertThat(report("monthly?year=2026"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$[*].currency",
                        v -> assertThat(v).asArray().containsExactly("TRY", "USD"))
                .hasPathSatisfying("$[0].months.length()", v -> assertThat(v).isEqualTo(12))
                .hasPathSatisfying("$[0].months[*].expense", v -> assertThat(v).asArray().startsWith(
                        "100.00", "300.00", "0.50", "0.00").endsWith("0.00"))
                .hasPathSatisfying("$[0].months[0].net", v -> assertThat(v).isEqualTo("900.00"))
                .hasPathSatisfying("$[1].months[0].expense", v -> assertThat(v).isEqualTo("30.00"))
                .hasPathSatisfying("$[1].months[1].income", v -> assertThat(v).isEqualTo("0.00"));
    }

    @Test
    void aYearWithoutTransactionsIsAllZero() {
        assertThat(report("monthly?year=2000&accountId=" + dollar))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$[0].months[*].net").asArray()
                .hasSize(12)
                .containsOnly("0.00");
    }

    @Test
    void byCategoryRollsSubcategoriesIntoTheirParent() {
        assertThat(report("by-category?from=2026-01-01&to=2026-12-31&currency=TRY"))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        [{"currency": "TRY", "total": "400.50", "categories": [
                          {"categoryId": %d, "name": "Car", "total": "300.00", "share": "74.91"},
                          {"categoryId": %d, "name": "Food", "total": "100.00", "share": "24.97"},
                          {"categoryId": null, "name": null, "total": "0.50", "share": "0.12"}
                        ]}]
                        """.formatted(car, food));
    }

    @Test
    void byCategorySharesAreComputedPerCurrency() {
        assertThat(report("by-category?from=2026-01-01&to=2026-12-31"))
                .bodyJson()
                .hasPathSatisfying("$[1].currency", v -> assertThat(v).isEqualTo("USD"))
                .hasPathSatisfying("$[1].categories[*].share",
                        v -> assertThat(v).asArray().containsExactly("100.00"));
    }

    @Test
    void byCategoryWithAParentListsItAndItsSubcategories() {
        assertThat(report("by-category?categoryId=" + car))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$[0].total", v -> assertThat(v).isEqualTo("300.00"))
                .hasPathSatisfying("$[0].categories[*].name",
                        v -> assertThat(v).asArray().containsExactly("Fuel", "Car"));
        assertThat(report("by-category?categoryId=" + fuel))
                .bodyJson()
                .extractingPath("$[0].categories[*].name").asArray().containsExactly("Fuel");
    }

    @Test
    void categoryFilterAppliesTheSameRuleToTotals() {
        assertThat(report("summary?currency=TRY&categoryId=" + car))
                .bodyJson()
                .extractingPath("$[0].expense").isEqualTo("300.00");
        assertThat(report("monthly?year=2026&currency=TRY&categoryId=" + fuel))
                .bodyJson()
                .extractingPath("$[0].months[0:2].expense").asArray().containsExactly("0.00", "200.00");
    }

    @Test
    void byCategoryCanReportIncome() {
        // an income category selects its own type
        for (String query : new String[] {"type=INCOME", "categoryId=" + wage}) {
            assertThat(report("by-category?currency=TRY&" + query))
                    .bodyJson()
                    .extractingPath("$[0].total").isEqualTo("1000.00");
        }
    }

    @Test
    void anotherUsersAccountOrCategoryYieldsNothing() throws UnsupportedEncodingException {
        String intruder = newUserAuthorization();

        assertThat(mvc.get().uri("/api/v1/reports/summary?accountId=" + lira)
                .header(HttpHeaders.AUTHORIZATION, intruder))
                .hasStatusOk()
                .bodyJson()
                .isStrictlyEqualTo("[]");
        assertThat(report("summary?currency=TRY&categoryId=999999999"))
                .bodyJson()
                .extractingPath("$[0].expense").isEqualTo("0.00");
    }

    @Test
    void rejectsInvalidParameters() {
        assertThat(report("monthly")).hasStatus(400);
        assertThat(report("monthly?year=0")).hasStatus(400);
        assertThat(report("summary?from=2026-02-01&to=2026-01-01")).hasStatus(400);
        assertThat(report("summary?currency=XYZ")).hasStatus(400);
        assertThat(report("by-category?type=NOPE")).hasStatus(400);
        assertThat(mvc.get().uri("/api/v1/reports/summary")).hasStatus(401);
    }

    private MvcTestResult report(String path) {
        return mvc.get().uri("/api/v1/reports/" + path)
                .header(HttpHeaders.AUTHORIZATION, owner)
                .exchange();
    }

    private long account(String authorization, String name, String currency)
            throws UnsupportedEncodingException {
        return id(post(authorization, "/api/v1/accounts", """
                {"name": "%s", "type": "BANK", "currency": "%s"}
                """.formatted(name, currency)));
    }

    private long category(String name, String type, Long parentId) throws UnsupportedEncodingException {
        return id(post(owner, "/api/v1/categories", """
                {"name": "%s", "type": "%s", "parentId": %s}
                """.formatted(name, type, parentId)));
    }

    private void add(long account, Long category, String type, String amount, String date) {
        assertThat(post(owner, "/api/v1/transactions", """
                {"accountId": %d, "categoryId": %s, "type": "%s", "amount": %s, "date": "%s"}
                """.formatted(account, category, type, amount, date))).hasStatus(201);
    }

    private MvcTestResult post(String authorization, String uri, String body) {
        return mvc.post().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, authorization)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private static long id(MvcTestResult result) throws UnsupportedEncodingException {
        assertThat(result).hasStatus(201);
        return JsonPath.<Number>read(result.getResponse().getContentAsString(), "$.id").longValue();
    }
}
