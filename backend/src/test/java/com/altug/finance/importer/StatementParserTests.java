package com.altug.finance.importer;

import static com.altug.finance.transaction.TransactionType.EXPENSE;
import static com.altug.finance.transaction.TransactionType.INCOME;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.altug.finance.common.error.BadRequestException;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.ClassPathResource;

class StatementParserTests {

    /** The profiles shipped with the application, not copies made for the test. */
    private static Map<String, BankProfile> profiles;

    private final StatementParser parser = new StatementParser();

    @BeforeAll
    static void loadProfiles() throws IOException {
        var sources = new YamlPropertySourceLoader()
                .load("profiles", new ClassPathResource("import-profiles.yml"));
        profiles = new Binder(ConfigurationPropertySources.from(sources))
                .bind("app.import", ImportProperties.class)
                .get()
                .profiles();
    }

    @Test
    void shipsTheTwoGenericProfiles() {
        assertThat(profiles).containsOnlyKeys("generic-tr", "generic-en");
    }

    @Test
    void readsATurkishStatementWithPreambleAndSignedAmounts() throws IOException {
        ParsedStatement result = parse("generic-tr-amount.csv", "generic-tr");

        assertThat(result.errors()).isEmpty();
        assertThat(result.rows())
                .extracting("row", "date", "type", "amount", "description")
                .containsExactly(
                        tuple(5L, LocalDate.of(2026, 1, 5), EXPENSE, new BigDecimal("1234.56"), "Örnek Market alışverişi"),
                        tuple(6L, LocalDate.of(2026, 1, 15), INCOME, new BigDecimal("25000.00"), "Örnek maaş; ocak"),
                        tuple(7L, LocalDate.of(2026, 1, 31), EXPENSE, new BigDecimal("450.50"), "Örnek elektrik faturası"));
    }

    @Test
    void readsTurkishDebitAndCreditColumnsWithUpperCaseHeaders() throws IOException {
        ParsedStatement result = parse("generic-tr-debit-credit.csv", "generic-tr");

        assertThat(result.errors()).isEmpty();
        assertThat(result.rows())
                .extracting("type", "amount")
                .containsExactly(tuple(EXPENSE, new BigDecimal("12000.00")), tuple(INCOME, new BigDecimal("99.90")), tuple(EXPENSE, new BigDecimal("85.00")));
    }

    @Test
    void readsEnglishStatements() throws IOException {
        assertThat(parse("generic-en-amount.csv", "generic-en").rows())
                .extracting("date", "type", "amount", "description")
                .containsExactly(
                        tuple(LocalDate.of(2026, 3, 1), EXPENSE, new BigDecimal("54.20"), "Sample grocery store"),
                        tuple(LocalDate.of(2026, 3, 2), INCOME, new BigDecimal("3500.00"), "Sample salary, March"));
        assertThat(parse("generic-en-debit-credit.csv", "generic-en").rows())
                .extracting("type", "amount")
                .containsExactly(tuple(EXPENSE, new BigDecimal("1200.00")), tuple(INCOME, new BigDecimal("15.75")));
    }

    @Test
    void invertSignFlipsTheAmountColumnButNotDebitAndCredit() {
        BankProfile base = profiles.get("generic-en");
        BankProfile card = new BankProfile(base.delimiter(), base.datePattern(), base.decimalSeparator(),
                base.groupingSeparator(), base.fallbackCharset(), base.columns(), true);
        assertThat(base.invertSign()).isFalse();

        byte[] signed = "Date,Description,Amount\n2026-01-01,Purchase,40\n2026-01-02,Refund,-15\n"
                .getBytes(StandardCharsets.UTF_8);
        assertThat(parser.parse(signed, card).rows())
                .extracting("type", "amount")
                .containsExactly(
                        tuple(EXPENSE, new BigDecimal("40.00")), tuple(INCOME, new BigDecimal("15.00")));

        byte[] columns = "Date,Description,Debit,Credit\n2026-01-01,Purchase,40,\n"
                .getBytes(StandardCharsets.UTF_8);
        assertThat(parser.parse(columns, card).rows()).extracting("type").containsExactly(EXPENSE);
    }

    @Test
    void reportsBadRowsAndKeepsTheGoodOnes() throws IOException {
        ParsedStatement result = parse("generic-tr-with-errors.csv", "generic-tr");

        assertThat(result.rows()).extracting("description").containsExactly("Geçerli satır");
        assertThat(result.errors())
                .extracting("code")
                .containsExactly(
                        RowProblem.INVALID_DATE, RowProblem.INVALID_DATE, RowProblem.INVALID_AMOUNT,
                        RowProblem.TOO_MANY_DECIMALS, RowProblem.ZERO_AMOUNT, RowProblem.MISSING_AMOUNT,
                        RowProblem.INVALID_DATE);
        assertThat(result.errors())
                .extracting("row", "message")
                .containsExactly(
                        tuple(2L, "Invalid date."),
                        tuple(3L, "Invalid date."),
                        tuple(4L, "Invalid amount format."),
                        tuple(5L, "Amount has more than 2 decimals."),
                        tuple(6L, "Amount is zero."),
                        tuple(7L, "Amount is missing."),
                        tuple(11L, "Invalid date."));
    }

    @Test
    void rejectsRowsWithBothDebitAndCreditOrNegativeCredit() {
        ParsedStatement result = parseText("""
                Date,Description,Debit,Credit
                2026-01-01,Both,1.00,2.00
                2026-01-01,Negative credit,,-2.00
                2026-01-01,Neither,,
                2026-01-01
                """, "generic-en");

        assertThat(result.rows()).isEmpty();
        assertThat(result.errors()).extracting("message").containsExactly(
                "Both debit and credit are filled in.",
                "Credit amount is negative.",
                "Amount is zero.",
                "Amount is zero.");
    }

    @Test
    void decodesWindows1254AndSkipsAByteOrderMark() {
        String text = "Tarih;Açıklama;Tutar\n01.01.2026;Şığçöü İ;-1,00\n";

        for (byte[] bytes : new byte[][] {
                text.getBytes(Charset.forName("windows-1254")),
                ("﻿" + text).getBytes(StandardCharsets.UTF_8)}) {
            assertThat(parser.parse(bytes, profiles.get("generic-tr")).rows())
                    .extracting("description")
                    .containsExactly("Şığçöü İ");
        }
    }

    @Test
    void shortensLongDescriptionsAndAllowsEmptyOnes() {
        ParsedStatement result = parseText(
                "Date,Description,Amount\n2026-01-01," + "x".repeat(300) + ",1\n2026-01-01,,1\n",
                "generic-en");

        assertThat(result.rows().get(0).description()).hasSize(255);
        assertThat(result.rows().get(1).description()).isNull();
    }

    @Test
    void rejectsFilesThatCannotBeRead() {
        // wrong profile: the delimiter does not split the header
        assertThatThrownBy(() -> parse("generic-en-amount.csv", "generic-tr"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> parseText("", "generic-en")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> parseText("Date,Description,Amount\n2026-01-01,\"unclosed,1\n", "generic-en"))
                .isInstanceOf(BadRequestException.class);
        String tooLong = "Date,Description,Amount\n" + "2026-01-01,x,1\n".repeat(StatementParser.MAX_ROWS + 1);
        assertThatThrownBy(() -> parseText(tooLong, "generic-en")).isInstanceOf(BadRequestException.class);
    }

    private ParsedStatement parse(String file, String profile) throws IOException {
        try (InputStream in = new ClassPathResource("statements/" + file).getInputStream()) {
            return parser.parse(in.readAllBytes(), profiles.get(profile));
        }
    }

    private ParsedStatement parseText(String text, String profile) {
        return parser.parse(text.getBytes(StandardCharsets.UTF_8), profiles.get(profile));
    }
}
