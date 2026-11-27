package com.altug.finance.importer;

import com.altug.finance.common.money.Money;
import java.math.BigDecimal;
import java.util.regex.Pattern;

/**
 * Strict on purpose: with Turkish separators a lenient parser would silently read "12.50" as 1250.
 */
final class AmountParser {

    private final String grouping;
    private final char decimal;
    private final Pattern format;

    AmountParser(char decimalSeparator, char groupingSeparator) {
        this.decimal = decimalSeparator;
        this.grouping = String.valueOf(groupingSeparator);
        String group = Pattern.quote(grouping);
        String point = Pattern.quote(String.valueOf(decimalSeparator));
        this.format = Pattern.compile(
                "[+-]?(\\d{1,3}(" + group + "\\d{3})+|\\d+)(" + point + "\\d+)?");
    }

    /** @throws RowException saying what is wrong with the text */
    BigDecimal parse(String text) {
        if (!format.matcher(text).matches()) {
            throw new RowException(RowProblem.INVALID_AMOUNT);
        }
        BigDecimal value = new BigDecimal(text.replace(grouping, "").replace(decimal, '.'))
                .stripTrailingZeros();
        if (value.scale() > Money.SCALE) {
            throw new RowException(RowProblem.TOO_MANY_DECIMALS);
        }
        if (value.precision() - value.scale() > Money.INTEGER_DIGITS) {
            throw new RowException(RowProblem.AMOUNT_TOO_LARGE);
        }
        return Money.normalize(value);
    }
}
