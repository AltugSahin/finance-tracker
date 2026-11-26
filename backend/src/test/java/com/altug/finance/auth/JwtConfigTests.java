package com.altug.finance.auth;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class JwtConfigTests {

    @Test
    void rejectsMissingOrShortSecretWithoutEchoingIt() {
        assertThatThrownBy(() -> JwtConfig.signingKey(""))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> JwtConfig.signingKey("change-me"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining("change-me");
    }
}
