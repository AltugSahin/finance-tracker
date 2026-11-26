package com.altug.finance.importer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class AmountParserTests {

    private final AmountParser turkish = new AmountParser(',', '.');
    private final AmountParser english = new AmountParser('.', ',');

    @Test
    void readsBothNotations() {
        assertThat(turkish.parse("1.234,56")).isEqualByComparingTo("1234.56");
        assertThat(turkish.parse("-1.234.567,8")).isEqualByComparingTo("-1234567.80");
        assertThat(turkish.parse("1234")).isEqualByComparingTo("1234");
        assertThat(turkish.parse("+5,00")).isEqualByComparingTo("5");
        assertThat(turkish.parse("1.250")).isEqualByComparingTo("1250");
        assertThat(english.parse("1,234.56")).isEqualByComparingTo("1234.56");
        assertThat(english.parse("12.50")).isEqualByComparingTo("12.5");
    }

    @Test
    void rejectsAmbiguousOrInvalidText() {
        for (String text : new String[] {"12.50", "1,234.56", "1.23,00", "12 TL", "abc", "-", "1,005",
                "1234567890123456"}) {
            assertThatThrownBy(() -> turkish.parse(text))
                    .as(text)
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }
}
