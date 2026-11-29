package com.altug.finance.report;

import com.altug.finance.auth.CurrentUserId;
import com.altug.finance.transaction.TransactionType;
import io.swagger.v3.oas.annotations.Parameter;
import java.time.LocalDate;
import java.util.List;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    public List<SummaryReport> summary(
            @CurrentUserId Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(required = false) TransactionType type,
            @Parameter(description = "Searches description and note, like the transaction listing.")
            @RequestParam(required = false) String q,
            @Parameter(description = "Only transactions created by this recurring rule.")
            @RequestParam(required = false) Long recurringRuleId,
            @ParameterObject ReportFilter filter) {
        return reportService.summary(userId, from, to, type, q, recurringRuleId, filter);
    }

    @GetMapping("/monthly")
    public List<MonthlyReport> monthly(
            @CurrentUserId Long userId,
            @RequestParam int year,
            @ParameterObject ReportFilter filter) {
        return reportService.monthly(userId, year, filter);
    }

    @GetMapping("/by-category")
    public List<CategoryReport> byCategory(
            @CurrentUserId Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(required = false) TransactionType type,
            @ParameterObject ReportFilter filter) {
        return reportService.byCategory(userId, from, to, type, filter);
    }
}
