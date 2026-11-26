package com.altug.finance.report;

import java.math.BigDecimal;

public record SummaryReport(String currency, BigDecimal income, BigDecimal expense, BigDecimal net) {
}
