package com.altug.finance.report;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.IntStream;

/** Percentages with two decimals that add up to exactly 100 (largest remainder method). */
final class Shares {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal STEP = new BigDecimal("0.01");

    private Shares() {
    }

    /** Expects positive amounts; returns the shares in the same order. */
    static List<BigDecimal> of(List<BigDecimal> amounts) {
        if (amounts.isEmpty()) {
            return List.of();
        }
        BigDecimal sum = amounts.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        List<BigDecimal> exact = amounts.stream()
                .map(amount -> amount.multiply(HUNDRED).divide(sum, 10, RoundingMode.DOWN))
                .toList();
        List<BigDecimal> shares = new ArrayList<>(
                exact.stream().map(value -> value.setScale(2, RoundingMode.DOWN)).toList());

        BigDecimal missing = HUNDRED.subtract(shares.stream().reduce(BigDecimal.ZERO, BigDecimal::add));
        int steps = missing.divide(STEP, 0, RoundingMode.UNNECESSARY).intValueExact();
        IntStream.range(0, shares.size())
                .boxed()
                .sorted(Comparator.comparing((Integer i) -> exact.get(i).subtract(shares.get(i))).reversed())
                .toList()
                .stream()
                .limit(steps)
                .forEach(i -> shares.set(i, shares.get(i).add(STEP)));
        return shares;
    }
}
