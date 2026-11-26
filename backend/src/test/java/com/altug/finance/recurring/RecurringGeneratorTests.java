package com.altug.finance.recurring;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import com.altug.finance.TestcontainersConfiguration;
import com.altug.finance.account.AccountService;
import com.altug.finance.account.AccountType;
import com.altug.finance.account.CreateAccountRequest;
import com.altug.finance.account.UpdateAccountRequest;
import com.altug.finance.common.error.ConflictException;
import com.altug.finance.transaction.Transaction;
import com.altug.finance.transaction.TransactionRepository;
import com.altug.finance.transaction.TransactionType;
import com.altug.finance.user.User;
import com.altug.finance.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** Drives the services directly with a controlled clock; no HTTP or tokens involved. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class RecurringGeneratorTests {

    private static final ZoneId ISTANBUL = ZoneId.of("Europe/Istanbul");

    @MockitoBean
    private Clock clock;

    @Autowired
    private RecurringRunner runner;

    @Autowired
    private RecurringRuleService ruleService;

    @Autowired
    private AccountService accountService;

    @Autowired
    private UserRepository users;

    @Autowired
    private TransactionRepository transactions;

    private Long user;
    private Long account;

    @BeforeEach
    void createUserAndAccount() {
        at("2026-04-15T12:00:00Z");
        user = users.save(new User("gen-" + UUID.randomUUID() + "@example.com", "hash", "Test")).getId();
        account = accountService.create(user,
                new CreateAccountRequest("Bank", AccountType.BANK, "TRY", null)).id();
    }

    @Test
    void catchesUpMissedOccurrencesAndDoesNotRepeatThem() {
        Long rule = monthlyFrom("2026-01-31");

        runner.runDueRules();

        assertThat(dates()).containsExactly(date("2026-01-31"), date("2026-02-28"), date("2026-03-31"));
        assertThat(ruleService.get(user, rule).nextRunDate()).isEqualTo("2026-04-30");

        runner.runDueRules();
        runner.runDueRules();
        assertThat(dates()).hasSize(3);
    }

    @Test
    void createsTheTransactionFromTheRule() {
        monthlyFrom("2026-04-01");

        runner.runDueRules();

        assertThat(own()).singleElement().satisfies(transaction -> {
            assertThat(transaction.getAmount()).isEqualByComparingTo("1500");
            assertThat(transaction.getType()).isEqualTo(TransactionType.EXPENSE);
            assertThat(transaction.getDescription()).isEqualTo("Rent");
            assertThat(transaction.getAccountId()).isEqualTo(account);
        });
    }

    @Test
    void todayIsDecidedInTheConfiguredZone() {
        monthlyFrom("2026-05-01");

        // 23:59 on 30 April in Istanbul
        at("2026-04-30T20:59:00Z");
        runner.runDueRules();
        assertThat(dates()).isEmpty();

        // 00:30 on 1 May in Istanbul, still 30 April in UTC
        at("2026-04-30T21:30:00Z");
        runner.runDueRules();
        assertThat(dates()).containsExactly(date("2026-05-01"));
    }

    @Test
    void aDeletedTransactionIsNotCreatedAgain() {
        monthlyFrom("2026-04-01");
        runner.runDueRules();
        transactions.delete(own().get(0));

        runner.runDueRules();

        assertThat(dates()).isEmpty();
    }

    @Test
    void deletingARuleKeepsItsTransactions() {
        Long rule = monthlyFrom("2026-04-01");
        runner.runDueRules();

        ruleService.delete(user, rule);

        assertThat(dates()).containsExactly(date("2026-04-01"));
    }

    @Test
    void manualRunCreatesOnlyWhatIsDue() {
        Long rule = monthlyFrom("2026-03-10");

        RunResponse first = ruleService.run(user, rule);
        RunResponse second = ruleService.run(user, rule);

        assertThat(first.created()).isEqualTo(2);
        assertThat(first.nextRunDate()).isEqualTo("2026-05-10");
        assertThat(second.created()).isZero();
    }

    @Test
    void pausedRulesDoNothing() {
        Long rule = ruleService.create(user, request("2026-01-31", false)).id();

        runner.runDueRules();

        assertThat(dates()).isEmpty();
        assertThatThrownBy(() -> ruleService.run(user, rule)).isInstanceOf(ConflictException.class);
    }

    @Test
    void whatFallsDueWhileTheAccountIsArchivedIsSkipped() {
        Long rule = monthlyFrom("2026-04-20");
        archive(true);

        at("2026-06-01T12:00:00Z");
        assertThatThrownBy(() -> ruleService.run(user, rule)).isInstanceOf(ConflictException.class);
        runner.runDueRules();
        assertThat(dates()).isEmpty();
        assertThat(ruleService.get(user, rule).nextRunDate()).isEqualTo("2026-06-20");

        archive(false);
        at("2026-06-20T12:00:00Z");
        runner.runDueRules();
        assertThat(dates()).containsExactly(date("2026-06-20"));
    }

    @Test
    void reopeningSkipsMissedDatesEvenIfTheGeneratorNeverRan() {
        monthlyFrom("2026-04-20");
        archive(true);

        at("2026-07-01T12:00:00Z");
        archive(false);
        runner.runDueRules();

        assertThat(dates()).isEmpty();
    }

    @Test
    void archivingFirstCreatesWhatWasAlreadyDue() {
        monthlyFrom("2026-04-01");

        archive(true);

        assertThat(dates()).containsExactly(date("2026-04-01"));
    }

    private void at(String instant) {
        when(clock.instant()).thenReturn(Instant.parse(instant));
        when(clock.getZone()).thenReturn(ISTANBUL);
    }

    private Long monthlyFrom(String start) {
        return ruleService.create(user, request(start, true)).id();
    }

    private RecurringRuleRequest request(String start, boolean active) {
        return new RecurringRuleRequest(account, null, TransactionType.EXPENSE, new BigDecimal("1500"),
                "Rent", Frequency.MONTHLY, 1, date(start), null, active);
    }

    private void archive(boolean archived) {
        accountService.update(user, account,
                new UpdateAccountRequest("Bank", AccountType.BANK, BigDecimal.ZERO, archived));
    }

    private List<Transaction> own() {
        return transactions.findAll().stream()
                .filter(transaction -> transaction.getUserId().equals(user))
                .toList();
    }

    private List<LocalDate> dates() {
        return own().stream().map(Transaction::getDate).sorted().toList();
    }

    private static LocalDate date(String text) {
        return LocalDate.parse(text);
    }
}
