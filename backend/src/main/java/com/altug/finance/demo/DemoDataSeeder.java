package com.altug.finance.demo;

import com.altug.finance.account.AccountService;
import com.altug.finance.account.AccountType;
import com.altug.finance.account.CreateAccountRequest;
import com.altug.finance.auth.AuthService;
import com.altug.finance.auth.RegisterRequest;
import com.altug.finance.category.CategoryResponse;
import com.altug.finance.category.CategoryService;
import com.altug.finance.category.CategoryType;
import com.altug.finance.category.CreateCategoryRequest;
import com.altug.finance.recurring.Frequency;
import com.altug.finance.recurring.RecurringGenerator;
import com.altug.finance.recurring.RecurringRuleRequest;
import com.altug.finance.recurring.RecurringRuleService;
import com.altug.finance.transaction.TransactionRequest;
import com.altug.finance.transaction.TransactionService;
import com.altug.finance.transaction.TransactionType;
import com.altug.finance.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Map;
import java.util.Random;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fills a demo user with a year of invented data. Active only with the "demo" profile, and never
 * together with a production profile. Does nothing if the demo user already exists, so it never
 * overwrites or adds to existing data.
 */
@Component
@Profile("demo & !prod & !production")
public class DemoDataSeeder implements ApplicationRunner {

    /** example.com is reserved for documentation, so no real mailbox can have this address. */
    static final String EMAIL = "demo@example.com";

    static final int MONTHS = 12;
    private static final int MIN_PASSWORD = 8;
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository users;
    private final AuthService auth;
    private final AccountService accounts;
    private final CategoryService categories;
    private final TransactionService transactions;
    private final RecurringRuleService rules;
    private final RecurringGenerator generator;
    private final Clock clock;
    private final String password;

    DemoDataSeeder(
            UserRepository users,
            AuthService auth,
            AccountService accounts,
            CategoryService categories,
            TransactionService transactions,
            RecurringRuleService rules,
            RecurringGenerator generator,
            Clock clock,
            @Value("${app.demo.password:}") String password) {
        this.users = users;
        this.auth = auth;
        this.accounts = accounts;
        this.categories = categories;
        this.transactions = transactions;
        this.rules = rules;
        this.generator = generator;
        this.clock = clock;
        this.password = requireUsable(password);
    }

    static String requireUsable(String password) {
        if (password == null || password.length() < MIN_PASSWORD) {
            // Never include the value itself in the message
            throw new IllegalStateException("The demo profile needs DEMO_PASSWORD with at least "
                    + MIN_PASSWORD + " characters");
        }
        return password;
    }

    /** All or nothing: a failure leaves no half-filled demo user behind. */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByEmail(EMAIL)) {
            log.info("Demo user already exists; nothing was added");
            return;
        }
        Long user = auth.register(new RegisterRequest(EMAIL, password, "Demo", "tr")).id();
        Data data = new Data(user);
        data.recurring();
        data.everyday();
        log.info("Demo data created for {}", EMAIL);
    }

    private final class Data {

        private final Long user;
        private final LocalDate today = LocalDate.now(clock);
        private final LocalDate firstDay = today.withDayOfMonth(1).minusMonths(MONTHS - 1L);
        /** Fixed seed: the same figures every time. */
        private final Random random = new Random(42);
        private final Map<String, Long> category;
        private final Long bank;
        private final Long cash;
        private final Long dollars;

        Data(Long user) {
            this.user = user;
            this.bank = account("Vadesiz Hesap", AccountType.BANK, "TRY", "25000");
            this.cash = account("Nakit", AccountType.CASH, "TRY", "20000");
            this.dollars = account("Dolar Birikim", AccountType.SAVINGS, "USD", "1500");

            Long transport = categories.list(user, CategoryType.EXPENSE).stream()
                    .filter(c -> c.name().equals("Ulaşım"))
                    .findFirst()
                    .orElseThrow()
                    .id();
            subcategory("Yakıt", transport, "#1976d2");
            subcategory("Toplu Taşıma", transport, "#64b5f6");
            // "Diğer" exists for both directions; none of the data below uses it
            this.category = categories.list(user, null).stream()
                    .filter(c -> !c.name().equals("Diğer"))
                    .collect(Collectors.toMap(CategoryResponse::name, CategoryResponse::id));
        }

        void recurring() {
            rule(bank, "Maaş", TransactionType.INCOME, "62000", "Örnek maaş ödemesi", 1);
            rule(bank, "Kira", TransactionType.EXPENSE, "18500", "Örnek ev kirası", 1);
            rule(bank, "Faturalar", TransactionType.EXPENSE, "449.90", "Örnek internet aboneliği", 15);
            rule(dollars, "Maaş", TransactionType.INCOME, "650", "Örnek danışmanlık ödemesi", 1);
            rule(dollars, "Eğlence", TransactionType.EXPENSE, "11.99", "Örnek yazılım aboneliği", 5);
        }

        void everyday() {
            for (int month = 0; month < MONTHS; month++) {
                LocalDate start = firstDay.plusMonths(month);
                for (int week = 0; week < 4; week++) {
                    spend(bank, "Market", start, 2 + week * 7, 900, 2400, "Örnek market alışverişi");
                    // Every other week: cash has no top-ups, as there are no transfers between accounts
                    if (week % 2 == 0) {
                        spend(cash, "Yeme İçme", start, 4 + week * 7, 150, 550, "Örnek kafe");
                    }
                }
                spend(bank, "Faturalar", start, 8, 450, 1100, "Örnek elektrik faturası");
                spend(bank, "Faturalar", start, 12, 200, 600, "Örnek su faturası");
                spend(bank, "Yakıt", start, 6, 1200, 2200, "Örnek akaryakıt");
                spend(cash, "Toplu Taşıma", start, 3, 250, 500, "Örnek ulaşım kartı");
                spend(bank, "Alışveriş", start, 18, 500, 3500, "Örnek mağaza");
                spend(bank, "Eğlence", start, 22, 200, 900, "Örnek sinema ve etkinlik");
                if (month % 3 == 1) {
                    spend(bank, "Sağlık", start, 16, 600, 2500, "Örnek eczane ve muayene");
                    spend(bank, "Eğitim", start, 20, 800, 2000, "Örnek kurs ücreti");
                }
                if (month % 4 == 2) {
                    add(bank, "Yatırım", TransactionType.INCOME, amount(700, 1800), start.plusDays(24),
                            "Örnek yatırım getirisi");
                    spend(dollars, "Alışveriş", start, 21, 20, 120, "Örnek yurt dışı alışverişi");
                }
            }
        }

        private Long account(String name, AccountType type, String currency, String opening) {
            return accounts.create(user,
                    new CreateAccountRequest(name, type, currency, new BigDecimal(opening))).id();
        }

        private void subcategory(String name, Long parent, String color) {
            categories.create(user, new CreateCategoryRequest(name, CategoryType.EXPENSE, parent, color));
        }

        /** Monthly from the first month; the generator then writes the history up to today. */
        private void rule(Long account, String categoryName, TransactionType type, String amount,
                String description, int dayOfMonth) {
            Long id = rules.create(user, new RecurringRuleRequest(
                    account, category.get(categoryName), type, new BigDecimal(amount), description,
                    Frequency.MONTHLY, 1, firstDay.withDayOfMonth(dayOfMonth), null, true)).id();
            generator.generate(id);
        }

        private void spend(Long account, String categoryName, LocalDate month, int dayOfMonth,
                int min, int max, String description) {
            add(account, categoryName, TransactionType.EXPENSE, amount(min, max),
                    month.withDayOfMonth(dayOfMonth), description);
        }

        private BigDecimal amount(int min, int max) {
            long cents = min * 100L + random.nextInt((max - min) * 100);
            return BigDecimal.valueOf(cents, 2);
        }

        /** Nothing is dated after today. */
        private void add(Long account, String categoryName, TransactionType type, BigDecimal amount,
                LocalDate date, String description) {
            if (!date.isAfter(today)) {
                transactions.create(user, new TransactionRequest(
                        account, category.get(categoryName), type, amount, date, description, null));
            }
        }
    }
}
