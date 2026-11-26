package com.altug.finance.auth;

import com.altug.finance.common.validation.MaxUtf8Bytes;
import com.altug.finance.user.Emails;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank String email,
        @NotBlank @MaxUtf8Bytes(72) String password) {

    public LoginRequest {
        email = Emails.normalize(email);
    }
}
