package com.altug.finance.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.AbstractIntegrationTest;
import com.altug.finance.user.User;
import com.altug.finance.user.UserRepository;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class AuthIntegrationTests extends AbstractIntegrationTest {

    private static final String PASSWORD = "correct-horse-battery";

    @Autowired
    private UserRepository users;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Test
    void registerThenLoginThenReadOwnProfile() throws UnsupportedEncodingException {
        String email = uniqueEmail();

        assertThat(register("  " + email.toUpperCase(java.util.Locale.ROOT) + " ", PASSWORD))
                .hasStatus(201)
                .bodyJson()
                .hasPathSatisfying("$.email", value -> assertThat(value).isEqualTo(email))
                .doesNotHavePath("$.password")
                .doesNotHavePath("$.passwordHash");

        MvcTestResult login = login(email, PASSWORD);
        assertThat(login).hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.tokenType", value -> assertThat(value).isEqualTo("Bearer"))
                .hasPathSatisfying("$.expiresIn", value -> assertThat(value).isEqualTo(3600));
        String token = JsonPath.read(login.getResponse().getContentAsString(), "$.accessToken");

        assertThat(me(token))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.email").isEqualTo(email);
    }

    @Test
    void storesOnlyABcryptHashOfThePassword() {
        String email = uniqueEmail();
        assertThat(register(email, PASSWORD)).hasStatus(201);

        User stored = users.findByEmail(email).orElseThrow();
        assertThat(stored.getPasswordHash()).startsWith("$2").doesNotContain(PASSWORD);
    }

    @Test
    void duplicateEmailIsAConflict() {
        String email = uniqueEmail();
        assertThat(register(email, PASSWORD)).hasStatus(201);

        assertThat(register(email.toUpperCase(java.util.Locale.ROOT), PASSWORD))
                .hasStatus(409)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() {
        String email = uniqueEmail();
        assertThat(register(email, PASSWORD)).hasStatus(201);

        for (MvcTestResult result : new MvcTestResult[] {
                login(email, "wrong-password"), login(uniqueEmail(), PASSWORD)}) {
            assertThat(result)
                    .hasStatus(401)
                    .bodyJson()
                    .extractingPath("$.detail").isEqualTo("Invalid email or password.");
        }
    }

    @Test
    void invalidRegistrationIsRejected() {
        assertThat(register("not-an-email", PASSWORD)).hasStatus(400);
        assertThat(register(uniqueEmail(), "short")).hasStatus(400);
        // 37 two-byte characters: under 72 characters but over BCrypt's 72 bytes
        assertThat(register(uniqueEmail(), "ş".repeat(37))).hasStatus(400);
    }

    @Test
    void protectedEndpointWithoutTokenIsUnauthorized() {
        assertThat(mvc.get().uri("/api/v1/auth/me"))
                .hasStatus(401)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
                .containsHeader(HttpHeaders.WWW_AUTHENTICATE)
                .bodyJson()
                .extractingPath("$.status").isEqualTo(401);
    }

    @Test
    void malformedAndExpiredTokensAreUnauthorized() {
        assertThat(me("not-a-token")).hasStatus(401);

        Instant past = Instant.now().minus(2, ChronoUnit.HOURS);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConfig.ISSUER)
                .subject("1")
                .issuedAt(past)
                .expiresAt(past.plus(1, ChronoUnit.HOURS))
                .build();
        String expired = jwtEncoder
                .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();

        assertThat(me(expired)).hasStatus(401);
    }

    private MvcTestResult register(String email, String password) {
        return mvc.post().uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "%s", "displayName": "Test User"}
                        """.formatted(email, password))
                .exchange();
    }

    private MvcTestResult login(String email, String password) {
        return mvc.post().uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "%s"}
                        """.formatted(email, password))
                .exchange();
    }

    private MvcTestResult me(String token) {
        return mvc.get().uri("/api/v1/auth/me")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }

    private static String uniqueEmail() {
        // The database is shared between tests
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
