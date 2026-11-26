package com.altug.finance.report;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class SharesTests {

    @Test
    void addUpToExactlyOneHundred() {
        assertThat(shares("1", "1", "1")).containsExactly(
                new BigDecimal("33.34"), new BigDecimal("33.33"), new BigDecimal("33.33"));
        for (int count : new int[] {1, 6, 7, 13}) {
            List<BigDecimal> shares = Shares.of(Collections.nCopies(count, BigDecimal.ONE));
            assertThat(shares.stream().reduce(BigDecimal.ZERO, BigDecimal::add))
                    .as("%d equal parts", count)
                    .isEqualByComparingTo("100");
        }
    }

    @Test
    void giveTheExtraStepToTheLargestRemainder() {
        // exact: 16.666.., 83.333..
        assertThat(shares("1", "5"))
                .containsExactly(new BigDecimal("16.67"), new BigDecimal("83.33"));
        assertThat(Shares.of(List.of())).isEmpty();
    }

    private static List<BigDecimal> shares(String... amounts) {
        return Shares.of(List.of(amounts).stream().map(BigDecimal::new).toList());
    }
}
