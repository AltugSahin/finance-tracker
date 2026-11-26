package com.altug.finance.report;

import java.math.BigDecimal;
import java.util.List;

/** Always twelve months, in order; months without transactions are zero. */
public record MonthlyReport(String currency, List<Month> months) {

    public record Month(int month, BigDecimal income, BigDecimal expense, BigDecimal net) {
    }
}
