package com.altug.finance.common.error;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Locale;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@WebMvcTest(controllers = GlobalExceptionHandlerTests.SampleController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandlerTests.SampleController.class)
class GlobalExceptionHandlerTests {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void invalidFieldReturnsProblemDetailWithFieldErrors() {
        assertThat(mvc.post().uri("/test/samples")
                .locale(Locale.forLanguageTag("tr-TR"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": " "}
                        """))
                .hasStatus(400)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .isLenientlyEqualTo("""
                        {
                          "status": 400,
                          "detail": "Request validation failed.",
                          "errors": [{"field": "name", "message": "must not be blank"}]
                        }
                        """);
    }

    @Test
    void malformedJsonReturnsProblemDetail() {
        assertThat(mvc.post().uri("/test/samples")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{not json"))
                .hasStatus(400)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.status").isEqualTo(400);
    }

    @RestController
    static class SampleController {

        @PostMapping("/test/samples")
        void create(@Valid @RequestBody SampleRequest request) {
        }
    }

    record SampleRequest(@NotBlank String name) {
    }
}
