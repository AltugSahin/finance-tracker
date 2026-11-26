package com.altug.finance.category;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class CategoryIntegrationTests extends AbstractIntegrationTest {

    private static final String CATEGORIES = "/api/v1/categories";

    private static final String[] ENGLISH_INCOME = {"Salary", "Investment", "Other"};
    private static final String[] ENGLISH_EXPENSE = {
            "Groceries", "Rent", "Bills", "Transport", "Dining out", "Health", "Education",
            "Entertainment", "Shopping", "Other"};
    private static final String[] TURKISH_INCOME = {"Maaş", "Yatırım", "Diğer"};
    private static final String[] TURKISH_EXPENSE = {
            "Market", "Kira", "Faturalar", "Ulaşım", "Yeme İçme", "Sağlık", "Eğitim",
            "Eğlence", "Alışveriş", "Diğer"};

    private String owner;

    @BeforeEach
    void createUser() throws UnsupportedEncodingException {
        owner = newUserAuthorization();
    }

    @Test
    void seedsEnglishCategoriesByDefaultAndWhenRequested() throws UnsupportedEncodingException {
        for (String localeField : new String[] {"", ", \"locale\": \"en\""}) {
            String user = registerWith(localeField);

            assertThat(names(user, "INCOME")).containsExactlyInAnyOrder(ENGLISH_INCOME);
            assertThat(names(user, "EXPENSE")).containsExactlyInAnyOrder(ENGLISH_EXPENSE);
        }
    }

    @Test
    void seedsTurkishCategories() throws UnsupportedEncodingException {
        String user = registerWith(", \"locale\": \"tr\"");

        assertThat(names(user, "INCOME")).containsExactlyInAnyOrder(TURKISH_INCOME);
        assertThat(names(user, "EXPENSE")).containsExactlyInAnyOrder(TURKISH_EXPENSE);
    }

    @Test
    void rejectsUnsupportedLocale() {
        assertThat(register("locale-" + UUID.randomUUID() + "@example.com", ", \"locale\": \"de\""))
                .hasStatus(400)
                .bodyJson()
                .extractingPath("$.errors[0].field").isEqualTo("locale");
    }

    @Test
    void createsReadsUpdatesAndDeletesACategory() throws UnsupportedEncodingException {
        MvcTestResult created = create(owner, "Pets", "EXPENSE", null);
        assertThat(created).hasStatus(201).containsHeader(HttpHeaders.LOCATION);
        String uri = created.getResponse().getHeader(HttpHeaders.LOCATION);

        assertThat(send(HttpMethod.PUT, uri, owner, """
                {"name": "Cats", "color": "#A1B2C3", "type": "INCOME"}
                """))
                .hasStatusOk()
                .bodyJson()
                // the type is not editable
                .isLenientlyEqualTo("""
                        {"name": "Cats", "color": "#A1B2C3", "type": "EXPENSE"}
                        """);

        assertThat(send(HttpMethod.DELETE, uri, owner, null)).hasStatus(204);
        assertThat(send(HttpMethod.GET, uri, owner, null)).hasStatus(404);
    }

    @Test
    void validatesInput() {
        assertThat(create(owner, "X", "SAVINGS", null)).hasStatus(400);
        assertThat(create(owner, " ", "EXPENSE", null)).hasStatus(400);
        assertThat(send(HttpMethod.POST, CATEGORIES, owner, """
                {"name": "Y", "type": "EXPENSE", "color": "red"}
                """)).hasStatus(400);
        assertThat(send(HttpMethod.GET, CATEGORIES + "?type=NOPE", owner, null)).hasStatus(400);
    }

    @Test
    void nameIsUniquePerType() {
        assertThat(create(owner, "Gift", "EXPENSE", null)).hasStatus(201);
        assertThat(create(owner, "Gift", "EXPENSE", null)).hasStatus(409);
        assertThat(create(owner, "Gift", "INCOME", null)).hasStatus(201);
    }

    @Test
    void allowsOnlyOneLevelOfSubcategoriesOfTheSameType() throws UnsupportedEncodingException {
        long parent = id(create(owner, "Car", "EXPENSE", null));
        long child = id(create(owner, "Fuel", "EXPENSE", parent));
        long standalone = id(create(owner, "Parking", "EXPENSE", null));

        assertThat(create(owner, "Too deep", "EXPENSE", child)).hasStatus(400);
        assertThat(create(owner, "Wrong type", "INCOME", parent)).hasStatus(400);
        // a parent cannot itself become a child, and nothing can be its own parent
        assertThat(move(parent, "Car", standalone)).hasStatus(400);
        assertThat(move(standalone, "Parking", standalone)).hasStatus(400);
        assertThat(move(standalone, "Parking", parent)).hasStatusOk();
    }

    @Test
    void cannotDeleteACategoryWithSubcategories() throws UnsupportedEncodingException {
        long parent = id(create(owner, "Home", "EXPENSE", null));
        long child = id(create(owner, "Repairs", "EXPENSE", parent));

        assertThat(send(HttpMethod.DELETE, CATEGORIES + "/" + parent, owner, null)).hasStatus(409);
        assertThat(send(HttpMethod.DELETE, CATEGORIES + "/" + child, owner, null)).hasStatus(204);
        assertThat(send(HttpMethod.DELETE, CATEGORIES + "/" + parent, owner, null)).hasStatus(204);
    }

    @Test
    void anotherUsersCategoryCannotBeSeenOrReferenced() throws UnsupportedEncodingException {
        long mine = id(create(owner, "Secret", "EXPENSE", null));
        String intruder = newUserAuthorization();
        String uri = CATEGORIES + "/" + mine;

        assertThat(send(HttpMethod.GET, uri, intruder, null)).hasStatus(404);
        assertThat(send(HttpMethod.PUT, uri, intruder, "{\"name\": \"Taken\"}")).hasStatus(404);
        assertThat(send(HttpMethod.DELETE, uri, intruder, null)).hasStatus(404);
        assertThat(create(intruder, "Child", "EXPENSE", mine)).hasStatus(400);
        assertThat(names(intruder, "EXPENSE")).doesNotContain("Secret");
    }

    private MvcTestResult register(String email, String localeField) {
        return mvc.post().uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "test-password", "displayName": "Test"%s}
                        """.formatted(email, localeField))
                .exchange();
    }

    private String registerWith(String localeField) throws UnsupportedEncodingException {
        String email = "locale-" + UUID.randomUUID() + "@example.com";
        assertThat(register(email, localeField)).hasStatus(201);
        MvcTestResult login = mvc.post().uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "test-password"}
                        """.formatted(email))
                .exchange();
        return "Bearer " + JsonPath.<String>read(login.getResponse().getContentAsString(), "$.accessToken");
    }

    private List<String> names(String authorization, String type) throws UnsupportedEncodingException {
        MvcTestResult result = send(HttpMethod.GET, CATEGORIES + "?type=" + type, authorization, null);
        assertThat(result).hasStatusOk();
        return JsonPath.read(
                result.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8), "$[*].name");
    }

    private MvcTestResult create(String authorization, String name, String type, Long parentId) {
        return send(HttpMethod.POST, CATEGORIES, authorization, """
                {"name": "%s", "type": "%s", "parentId": %s}
                """.formatted(name, type, parentId));
    }

    private MvcTestResult move(long id, String name, long parentId) {
        return send(HttpMethod.PUT, CATEGORIES + "/" + id, owner, """
                {"name": "%s", "parentId": %d}
                """.formatted(name, parentId));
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
