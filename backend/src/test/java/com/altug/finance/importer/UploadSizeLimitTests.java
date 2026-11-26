package com.altug.finance.importer;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.TestcontainersConfiguration;
import com.jayway.jsonpath.JsonPath;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** Runs a real server: the multipart size limit is enforced by it, not by MockMvc. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class UploadSizeLimitTests {

    private static final int LIMIT = 2 * 1024 * 1024;
    private static final String BOUNDARY = "test-boundary";

    @LocalServerPort
    private int port;

    private final HttpClient client = HttpClient.newHttpClient();
    private String token;
    private long account;

    @BeforeEach
    void createUserAndAccount() throws IOException, InterruptedException {
        String credentials = """
                {"email": "size-%s@example.com", "password": "test-password", "displayName": "Test"}
                """.formatted(UUID.randomUUID());
        postJson("/api/v1/auth/register", credentials);
        token = JsonPath.read(postJson("/api/v1/auth/login", credentials).body(), "$.accessToken");
        account = JsonPath.<Number>read(postJson("/api/v1/accounts", """
                {"name": "Wallet", "type": "CASH", "currency": "TRY"}
                """).body(), "$.id").longValue();
    }

    @Test
    void acceptsAFileOfExactlyTheLimit() throws IOException, InterruptedException {
        HttpResponse<String> response = preview(statementOfSize(LIMIT));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(JsonPath.<Integer>read(response.body(), "$.newCount")).isPositive();
    }

    @Test
    void rejectsAFileOneByteOverTheLimit() throws IOException, InterruptedException {
        HttpResponse<String> response = preview(statementOfSize(LIMIT + 1));

        assertThat(response.statusCode()).isEqualTo(413);
        assertThat(response.headers().firstValue("Content-Type")).hasValue("application/problem+json");
    }

    @Test
    void rejectsAMuchLargerFileWithTheSameResponse() throws IOException, InterruptedException {
        assertThat(preview(statementOfSize(3 * LIMIT)).statusCode()).isEqualTo(413);
    }

    /** A valid statement of exactly {@code size} bytes that stays under the row limit. */
    private static byte[] statementOfSize(int size) {
        StringBuilder csv = new StringBuilder("Date,Description,Amount,Padding\n");
        String row = "2026-01-05,Sample,-1.00," + "x".repeat(1000) + "\n";
        while (csv.length() + 2 * row.length() <= size) {
            csv.append(row);
        }
        String prefix = "2026-01-05,Sample,-1.00,";
        csv.append(prefix);
        csv.append("x".repeat(size - csv.length()));
        byte[] bytes = csv.toString().getBytes(StandardCharsets.US_ASCII);
        assertThat(bytes).hasSize(size);
        return bytes;
    }

    private HttpResponse<String> preview(byte[] file) throws IOException, InterruptedException {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        body.writeBytes(field("accountId", String.valueOf(account)));
        body.writeBytes(field("profile", "generic-en"));
        body.writeBytes(("--" + BOUNDARY + "\r\n"
                + "Content-Disposition: form-data; name=\"file\"; filename=\"sample.csv\"\r\n"
                + "Content-Type: text/csv\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        body.writeBytes(file);
        body.writeBytes(("\r\n--" + BOUNDARY + "--\r\n").getBytes(StandardCharsets.US_ASCII));

        return client.send(
                request("/api/v1/imports/preview")
                        .header("Content-Type", "multipart/form-data; boundary=" + BOUNDARY)
                        .header("Authorization", "Bearer " + token)
                        .POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray()))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private static byte[] field(String name, String value) {
        return ("--" + BOUNDARY + "\r\n"
                + "Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n"
                + value + "\r\n").getBytes(StandardCharsets.US_ASCII);
    }

    private HttpResponse<String> postJson(String path, String json) throws IOException, InterruptedException {
        HttpRequest.Builder request = request(path)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
    }
}
