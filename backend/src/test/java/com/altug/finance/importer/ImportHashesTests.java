package com.altug.finance.importer;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class ImportHashesTests {

    @Test
    void numbersIdenticalRowsAndIsRepeatable() {
        List<ParsedStatement.Row> rows = List.of(
                row(2, TransactionType.EXPENSE, "Coffee"), row(3, TransactionType.EXPENSE, "Coffee"));

        List<String> hashes = ImportHashes.of(rows);

        assertThat(hashes).doesNotHaveDuplicates().isEqualTo(ImportHashes.of(rows));
    }

    @Test
    void ignoresRowPositionAndSpacingButNotDirection() {
        String hash = ImportHashes.of(List.of(row(2, TransactionType.EXPENSE, "Corner  shop"))).get(0);

        assertThat(ImportHashes.of(List.of(row(9, TransactionType.EXPENSE, "Corner shop")))).containsExactly(hash);
        assertThat(ImportHashes.of(List.of(row(2, TransactionType.INCOME, "Corner shop")))).doesNotContain(hash);
    }

    private static ParsedStatement.Row row(long number, TransactionType type, String description) {
        return new ParsedStatement.Row(
                number, LocalDate.of(2026, 1, 5), type, new BigDecimal("45.00"), description);
    }
}
