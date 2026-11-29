package com.altug.finance.report;

import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.category.Category;
import com.altug.finance.category.CategoryRepository;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.money.Money;
import com.altug.finance.transaction.TransactionFilter;
import com.altug.finance.transaction.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Currency;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Amounts of different currencies are never added together: every report is grouped by the currency
 * of the account. Each currency held by a selected account appears, even without transactions.
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ReportRepository reports;
    private final AccountRepository accounts;
    private final CategoryRepository categories;

    private final SummaryQuery summaries;

    ReportService(
            ReportRepository reports,
            SummaryQuery summaries,
            AccountRepository accounts,
            CategoryRepository categories) {
        this.reports = reports;
        this.summaries = summaries;
        this.accounts = accounts;
        this.categories = categories;
    }

    /** Takes every criterion of the transaction listing, plus a currency. */
    public List<SummaryReport> summary(
            Long userId,
            LocalDate from,
            LocalDate to,
            TransactionType type,
            String q,
            Long recurringRuleId,
            ReportFilter filter) {
        Period period = Period.of(from, to);
        Map<Long, String> currencyByAccount = currencyByAccount(userId, filter);
        SortedMap<String, List<AggregateRow>> groups = emptyGroups(currencyByAccount);
        TransactionFilter criteria = new TransactionFilter(
                period.from(), period.to(), filter.accountId(), filter.categoryId(), type, q, recurringRuleId);
        summaries.totals(userId, criteria).stream()
                .filter(row -> currencyByAccount.containsKey(row.accountId()))
                .forEach(row -> groups.get(currencyByAccount.get(row.accountId())).add(row));
        return groups.entrySet().stream()
                .map(group -> {
                    BigDecimal income = sum(group.getValue(), TransactionType.INCOME);
                    BigDecimal expense = sum(group.getValue(), TransactionType.EXPENSE);
                    return new SummaryReport(group.getKey(), income, expense, income.subtract(expense));
                })
                .toList();
    }

    public List<MonthlyReport> monthly(Long userId, int year, ReportFilter filter) {
        Map<Long, Category> owned = categoriesOf(userId);
        return rowsByCurrency(userId, Period.ofYear(year), filter, owned).entrySet().stream()
                .map(group -> new MonthlyReport(group.getKey(), IntStream.rangeClosed(1, 12)
                        .mapToObj(month -> month(month, group.getValue()))
                        .toList()))
                .toList();
    }

    /**
     * Without a category filter, subcategories are added to their top-level category. With one, the
     * selected category and each of its subcategories are listed separately.
     *
     * @param type defaults to the filtered category's type, otherwise to expenses
     */
    public List<CategoryReport> byCategory(
            Long userId, LocalDate from, LocalDate to, TransactionType type, ReportFilter filter) {
        Map<Long, Category> owned = categoriesOf(userId);
        TransactionType wanted = type != null ? type : defaultType(owned.get(filter.categoryId()));
        boolean rollUp = filter.categoryId() == null;

        return rowsByCurrency(userId, Period.of(from, to), filter, owned).entrySet().stream()
                .map(group -> {
                    // A null key collects the transactions without a category
                    Map<Long, BigDecimal> totals = new HashMap<>();
                    for (AggregateRow row : group.getValue()) {
                        if (row.type() == wanted) {
                            Long key = rollUp ? topLevel(row.categoryId(), owned) : row.categoryId();
                            totals.put(key, totals.getOrDefault(key, BigDecimal.ZERO).add(row.total()));
                        }
                    }
                    return categoryReport(group.getKey(), totals, owned);
                })
                .toList();
    }

    private SortedMap<String, List<AggregateRow>> rowsByCurrency(
            Long userId, Period period, ReportFilter filter, Map<Long, Category> owned) {
        Map<Long, String> currencyByAccount = currencyByAccount(userId, filter);
        SortedMap<String, List<AggregateRow>> groups = emptyGroups(currencyByAccount);
        if (!currencyByAccount.isEmpty()) {
            reports.aggregate(userId, currencyByAccount.keySet(), period.from(), period.to()).stream()
                    .filter(row -> matchesCategory(row, filter.categoryId(), owned))
                    .forEach(row -> groups.get(currencyByAccount.get(row.accountId())).add(row));
        }
        return groups;
    }

    /** The accounts a report covers, with their currencies. */
    private Map<Long, String> currencyByAccount(Long userId, ReportFilter filter) {
        String currency = normalizedCurrency(filter.currency());
        return accounts.findByUserIdOrderByName(userId).stream()
                .filter(account -> filter.accountId() == null || account.getId().equals(filter.accountId()))
                .filter(account -> currency == null || account.getCurrency().equals(currency))
                .collect(Collectors.toMap(Account::getId, Account::getCurrency));
    }

    private static SortedMap<String, List<AggregateRow>> emptyGroups(Map<Long, String> currencyByAccount) {
        SortedMap<String, List<AggregateRow>> groups = new TreeMap<>();
        currencyByAccount.values().forEach(code -> groups.put(code, new ArrayList<>()));
        return groups;
    }

    /** Same rule as the transaction listing: a category includes its subcategories. */
    private static boolean matchesCategory(AggregateRow row, Long categoryId, Map<Long, Category> owned) {
        if (categoryId == null) {
            return true;
        }
        Category category = owned.get(row.categoryId());
        return category != null
                && (category.getId().equals(categoryId) || Objects.equals(category.getParentId(), categoryId));
    }

    private Map<Long, Category> categoriesOf(Long userId) {
        Map<Long, Category> byId = new HashMap<>();
        categories.findByUserIdOrderByTypeAscNameAsc(userId)
                .forEach(category -> byId.put(category.getId(), category));
        return byId;
    }

    private static Long topLevel(Long categoryId, Map<Long, Category> owned) {
        Category category = owned.get(categoryId);
        if (category == null) {
            return null;
        }
        return category.getParentId() != null ? category.getParentId() : category.getId();
    }

    private static TransactionType defaultType(Category filtered) {
        return filtered == null ? TransactionType.EXPENSE : TransactionType.valueOf(filtered.getType().name());
    }

    private static CategoryReport categoryReport(
            String currency, Map<Long, BigDecimal> totals, Map<Long, Category> owned) {
        Function<Map.Entry<Long, BigDecimal>, String> name = entry ->
                entry.getKey() == null ? "" : owned.get(entry.getKey()).getName();
        List<Map.Entry<Long, BigDecimal>> sorted = totals.entrySet().stream()
                .sorted(Comparator.comparing((Map.Entry<Long, BigDecimal> entry) -> entry.getValue())
                        .reversed()
                        .thenComparing(name))
                .toList();
        List<BigDecimal> shares = Shares.of(sorted.stream().map(Map.Entry::getValue).toList());

        List<CategoryReport.Item> items = IntStream.range(0, sorted.size())
                .mapToObj(i -> {
                    Category category = owned.get(sorted.get(i).getKey());
                    return new CategoryReport.Item(
                            sorted.get(i).getKey(),
                            category == null ? null : category.getName(),
                            category == null ? null : category.getColor(),
                            Money.normalize(sorted.get(i).getValue()),
                            shares.get(i));
                })
                .toList();
        BigDecimal total = totals.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CategoryReport(currency, Money.normalize(total), items);
    }

    private static MonthlyReport.Month month(int month, List<AggregateRow> rows) {
        List<AggregateRow> inMonth = rows.stream().filter(row -> row.month() == month).toList();
        BigDecimal income = sum(inMonth, TransactionType.INCOME);
        BigDecimal expense = sum(inMonth, TransactionType.EXPENSE);
        return new MonthlyReport.Month(month, income, expense, income.subtract(expense));
    }

    private static BigDecimal sum(List<AggregateRow> rows, TransactionType type) {
        return Money.normalize(rows.stream()
                .filter(row -> row.type() == type)
                .map(AggregateRow::total)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    private static String normalizedCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            return null;
        }
        try {
            return Currency.getInstance(currency.strip().toUpperCase(Locale.ROOT)).getCurrencyCode();
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("\"currency\" must be an ISO 4217 currency code.");
        }
    }
}
