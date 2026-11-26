package com.altug.finance.auth;

import com.altug.finance.common.validation.MaxUtf8Bytes;
import com.altug.finance.user.Emails;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Email @Size(max = 254) String email,
        // BCrypt only uses the first 72 bytes of a password
        @NotBlank @Size(min = 8) @MaxUtf8Bytes(72) String password,
        @NotBlank @Size(max = 100) String displayName,
        // Language of the default categories; not stored
        @Pattern(regexp = "en|tr", message = "must be \"en\" or \"tr\"") String locale) {

    public RegisterRequest {
        email = Emails.normalize(email);
        locale = locale == null ? "en" : locale;
    }
}
