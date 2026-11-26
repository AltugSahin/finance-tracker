package com.altug.finance.user;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Locale;
import org.junit.jupiter.api.Test;

class EmailsTests {

    @Test
    void normalizesIndependentlyOfTheDefaultLocale() {
        Locale previous = Locale.getDefault();
        Locale.setDefault(Locale.forLanguageTag("tr-TR"));
        try {
            assertThat(Emails.normalize("  INFO@Example.COM ")).isEqualTo("info@example.com");
        } finally {
            Locale.setDefault(previous);
        }
    }
}
