package com.altug.finance;

import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/**
 * Base class for full-stack tests. Subclasses share one application context, and therefore one
 * PostgreSQL container, as long as they do not customize the context.
 */
@SpringBootTest(properties = "management.endpoint.health.show-components=always")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
public abstract class AbstractIntegrationTest {

    @Autowired
    protected MockMvcTester mvc;

    /** Registers a new user and returns the value for the Authorization header. */
    protected String newUserAuthorization() throws UnsupportedEncodingException {
        String email = "user-" + UUID.randomUUID() + "@example.com";
        String body = """
                {"email": "%s", "password": "test-password", "displayName": "Test User"}
                """.formatted(email);
        mvc.post().uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
        String login = mvc.post().uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange()
                .getResponse().getContentAsString();
        return "Bearer " + JsonPath.<String>read(login, "$.accessToken");
    }
}
