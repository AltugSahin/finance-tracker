package com.altug.finance.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.altug.finance.TestcontainersConfiguration;
import com.altug.finance.account.AccountResponse;
import com.altug.finance.account.AccountService;
import com.altug.finance.auth.AuthService;
import com.altug.finance.auth.LoginRequest;
import com.altug.finance.recurring.RecurringRuleResponse;
import com.altug.finance.recurring.RecurringRuleService;
import com.altug.finance.transaction.Transaction;
import com.altug.finance.transaction.TransactionRepository;
import com.altug.finance.user.UserRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = "app.demo.password=" + DemoDataSeederTests.PASSWORD)
@ActiveProfiles("demo")
@Import(TestcontainersConfiguration.class)
class DemoDataSeederTests {

    /** A throwaway value for this test only. */
    static final String PASSWORD = "test-only-demo-password";

    @Autowired
    private DemoDataSeeder seeder;

    @Autowired
    private UserRepository users;

    @Autowired
    private AuthService auth;

    @Autowired
    private AccountService accounts;

    @Autowired
    private RecurringRuleService rules;

    @Autowired
    private TransactionRepository transactions;

    @Autowired
    private Clock clock;

    private Long demoUser() {
        return users.findByEmail(DemoDataSeeder.EMAIL).orElseThrow().getId();
    }

    private List<Transaction> demoTransactions() {
        Long user = demoUser();
        return transactions.findAll().stream().filter(t -> t.getUserId().equals(user)).toList();
    }

    private List<String> descriptions() {
        return demoTransactions().stream().map(Transaction::getDescription).distinct().toList();
    }

    @Test
    void createsAUserThatCanSignIn() {
        assertThat(auth.login(new LoginRequest(DemoDataSeeder.EMAIL, PASSWORD)).accessToken()).isNotBlank();
    }

    @Test
    void coversTwelveMonthsAndNothingInTheFuture() {
        LocalDate today = LocalDate.now(clock);
        List<LocalDate> dates = demoTransactions().stream().map(Transaction::getDate).toList();

        assertThat(dates.stream().map(YearMonth::from).distinct()).hasSize(DemoDataSeeder.MONTHS);
        assertThat(dates).allSatisfy(date -> assertThat(date).isBeforeOrEqualTo(today));
        assertThat(dates.size()).isGreaterThan(150);
    }

    @Test
    void hasTwoCurrenciesWithBelievableBalances() {
        List<AccountResponse> own = accounts.list(demoUser());

        assertThat(own).extracting(AccountResponse::currency).containsOnly("TRY", "USD").contains("USD");
        assertThat(own).allSatisfy(account ->
                assertThat(accounts.balance(demoUser(), account.id()).balance())
                        .as(account.name())
                        .isPositive());
    }

    @Test
    void hasRecurringRulesThatAreUpToDate() {
        LocalDate today = LocalDate.now(clock);
        List<RecurringRuleResponse> own = rules.list(demoUser());

        assertThat(own).hasSizeGreaterThanOrEqualTo(4);
        assertThat(own).allSatisfy(rule -> assertThat(rule.nextRunDate()).isAfter(today));
    }

    @Test
    void runningAgainAddsNothing() {
        int before = demoTransactions().size();

        seeder.run(new DefaultApplicationArguments());

        assertThat(demoTransactions()).hasSize(before);
        assertThat(accounts.list(demoUser())).hasSize(3);
    }

    @Test
    void describesTransactionsNaturally() {
        assertThat(descriptions())
                .contains("Haftalık market", "Sinema bileti", "İnternet faturası", "Kafe", "Maaş")
                .allSatisfy(text -> assertThat(text).isNotBlank().doesNotContain("Örnek", "@"));
    }

    @Test
    void refusesAMissingOrShortPasswordWithoutEchoingIt() {
        assertThatThrownBy(() -> DemoDataSeeder.requireUsable("")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> DemoDataSeeder.requireUsable("short7!"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining("short7!");
    }
}
