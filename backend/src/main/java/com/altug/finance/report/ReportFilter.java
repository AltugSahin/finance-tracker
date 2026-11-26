package com.altug.finance.report;

/** Optional restrictions shared by all reports. */
public record ReportFilter(Long accountId, Long categoryId, String currency) {
}
