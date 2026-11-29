package com.altug.finance.transaction;

import static org.assertj.core.api.Assertions.assertThat;

import com.altug.finance.TestcontainersConfiguration;
import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.account.AccountType;
import com.altug.finance.category.Category;
import com.altug.finance.category.CategoryRepository;
import com.altug.finance.category.CategoryType;
import com.altug.finance.config.ClockConfig;
import com.altug.finance.config.JpaAuditingConfig;
import com.altug.finance.user.User;
import com.altug.finance.user.UserRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;

@DataJpaTest
@Import({TestcontainersConfiguration.class, ClockConfig.class, JpaAuditingConfig.class})
class TransactionSpecificationsTests {

    private static final LocalDate JAN_01 = LocalDate.of(2026, 1, 1);
    private static final LocalDate JAN_31 = LocalDate.of(2026, 1, 31);
    private static final LocalDate FEB_01 = LocalDate.of(2026, 2, 1);

    @Autowired
    private TransactionRepository transactions;

    @Autowired
    private UserRepository users;

    @Autowired
    private AccountRepository accounts;

    @Autowired
    private CategoryRepository categories;

    private Long user;
    private Long wallet;
    private Long bank;
    private Long food;

    @BeforeEach
    void createData() {
        user = newUser("owner@example.com");
        wallet = newAccount(user, "Wallet");
        bank = newAccount(user, "Bank");
        food = categories.save(new Category(user, "Food", CategoryType.EXPENSE, null, null)).getId();

        save(user, wallet, food, TransactionType.EXPENSE, JAN_01, "MİLPERA alışverişi", null);
        save(user, bank, null, TransactionType.INCOME, JAN_31, "Maaş", "OCAK ödemesi");
        save(user, bank, food, TransactionType.EXPENSE, FEB_01, "IŞIK Restaurant", "50% indirim");

        Long other = newUser("other@example.com");
        save(other, newAccount(other, "Wallet"), null, TransactionType.EXPENSE, JAN_01, "Milpera", null);
    }

    @Test
    void withoutCriteriaReturnsOnlyTheUsersTransactions() {
        assertThat(find(null, null, null, null, null, null))
                .containsExactlyInAnyOrder("MİLPERA alışverişi", "Maaş", "IŞIK Restaurant");
    }

    @Test
    void dateBoundsAreInclusive() {
        assertThat(find(JAN_01, JAN_31, null, null, null, null))
                .containsExactlyInAnyOrder("MİLPERA alışverişi", "Maaş");
        assertThat(find(FEB_01, null, null, null, null, null)).containsExactly("IŞIK Restaurant");
        assertThat(find(null, JAN_01, null, null, null, null)).containsExactly("MİLPERA alışverişi");
    }

    @Test
    void combinesAccountCategoryAndType() {
        assertThat(find(null, null, bank, null, null, null))
                .containsExactlyInAnyOrder("Maaş", "IŞIK Restaurant");
        assertThat(find(null, null, bank, food, null, null)).containsExactly("IŞIK Restaurant");
        assertThat(find(null, null, null, food, TransactionType.EXPENSE, null))
                .containsExactlyInAnyOrder("MİLPERA alışverişi", "IŞIK Restaurant");
        assertThat(find(null, null, null, null, TransactionType.INCOME, null)).containsExactly("Maaş");
        assertThat(find(JAN_01, JAN_31, bank, food, null, null)).isEmpty();
    }

    @Test
    void categoryFilterIncludesSubcategories() {
        Long organic = newSubcategory("Organic", food);
        Long snacks = newSubcategory("Snacks", food);
        save(user, wallet, organic, TransactionType.EXPENSE, JAN_01, "Farm box", null);
        save(user, wallet, snacks, TransactionType.EXPENSE, JAN_31, "Chips", null);

        assertThat(find(null, null, null, food, null, null))
                .containsExactlyInAnyOrder("MİLPERA alışverişi", "IŞIK Restaurant", "Farm box", "Chips");
        // a subcategory matches only itself: neither its parent nor its siblings
        assertThat(find(null, null, null, organic, null, null)).containsExactly("Farm box");
        // still combined with the other criteria
        assertThat(find(null, JAN_01, null, food, null, null))
                .containsExactlyInAnyOrder("MİLPERA alışverişi", "Farm box");
    }

    @Test
    void anotherUsersCategoryMatchesNothing() {
        Long other = users.findByEmail("other@example.com").orElseThrow().getId();
        Long theirs = categories.save(new Category(other, "Theirs", CategoryType.EXPENSE, null, null)).getId();

        assertThat(find(null, null, null, theirs, null, null)).isEmpty();
    }

    @Test
    void searchIgnoresCaseIncludingTurkishLetters() {
        for (String term : new String[] {"milpera", "MILPERA", "Mİlpera", "mılpera", "ALIŞVERİŞ"}) {
            assertThat(find(null, null, null, null, null, term))
                    .as(term)
                    .containsExactly("MİLPERA alışverişi");
        }
        assertThat(find(null, null, null, null, null, "ışık")).containsExactly("IŞIK Restaurant");
        assertThat(find(null, null, null, null, null, "restaurant")).containsExactly("IŞIK Restaurant");
    }

    @Test
    void searchCoversTheNoteAndCombinesWithOtherCriteria() {
        assertThat(find(null, null, null, null, null, "ocak ÖDEME")).containsExactly("Maaş");
        assertThat(find(null, null, wallet, null, null, "ocak")).isEmpty();
    }

    @Test
    void searchTreatsWildcardCharactersLiterally() {
        assertThat(find(null, null, null, null, null, "%")).containsExactly("IŞIK Restaurant");
        assertThat(find(null, null, null, null, null, "_")).isEmpty();
        assertThat(find(null, null, null, null, null, "\\")).isEmpty();
    }

    private List<String> find(
            LocalDate from, LocalDate to, Long accountId, Long categoryId, TransactionType type, String q) {
        TransactionFilter filter = new TransactionFilter(from, to, accountId, categoryId, type, q, null);
        return transactions.findAll(TransactionSpecifications.matching(user, filter)).stream()
                .map(Transaction::getDescription)
                .toList();
    }

    private Long newSubcategory(String name, Long parentId) {
        return categories.save(new Category(user, name, CategoryType.EXPENSE, parentId, null)).getId();
    }

    private Long newUser(String email) {
        return users.save(new User(email, "hash", "Test")).getId();
    }

    private Long newAccount(Long userId, String name) {
        return accounts.save(new Account(userId, name, AccountType.CASH, "TRY", BigDecimal.ZERO)).getId();
    }

    private void save(Long userId, Long accountId, Long categoryId, TransactionType type,
            LocalDate date, String description, String note) {
        transactions.save(new Transaction(userId, new TransactionRequest(
                accountId, categoryId, type, BigDecimal.TEN, date, description, note)));
    }
}
