package com.altug.finance.transaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.account.AccountType;
import com.altug.finance.category.Category;
import com.altug.finance.category.CategoryRepository;
import com.altug.finance.category.CategoryType;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ConflictException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTests {

    @Mock
    private TransactionRepository transactions;

    @Mock
    private AccountRepository accounts;

    @Mock
    private CategoryRepository categories;

    private TransactionService service;

    @BeforeEach
    void createService() {
        service = new TransactionService(transactions, new TransactionReferences(accounts, categories));
    }

    private final TransactionRequest request = new TransactionRequest(
            1L, 2L, TransactionType.EXPENSE, new BigDecimal("10.50"), LocalDate.of(2026, 1, 31), null, null);

    private final Account account =
            new Account(7L, "Wallet", AccountType.CASH, "TRY", BigDecimal.ZERO);

    @Test
    void savesTheTransactionForTheGivenUser() {
        givenAccount();
        givenCategory(CategoryType.EXPENSE);
        when(transactions.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        TransactionResponse response = service.create(7L, request);

        assertThat(response.amount()).isEqualByComparingTo("10.5");
        assertThat(response.accountId()).isEqualTo(1L);
    }

    @Test
    void rejectsACategoryOfTheOtherType() {
        givenAccount();
        givenCategory(CategoryType.INCOME);

        assertThatThrownBy(() -> service.create(7L, request)).isInstanceOf(BadRequestException.class);
        verify(transactions, never()).saveAndFlush(any());
    }

    @Test
    void rejectsAnArchivedAccount() {
        account.update("Wallet", AccountType.CASH, BigDecimal.ZERO, true);
        givenAccount();

        assertThatThrownBy(() -> service.create(7L, request)).isInstanceOf(ConflictException.class);
        verify(transactions, never()).saveAndFlush(any());
    }

    @Test
    void rejectsAnAccountTheUserDoesNotOwn() {
        when(accounts.findByIdAndUserId(1L, 7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(7L, request)).isInstanceOf(BadRequestException.class);
        verify(transactions, never()).saveAndFlush(any());
    }

    private void givenAccount() {
        when(accounts.findByIdAndUserId(1L, 7L)).thenReturn(Optional.of(account));
    }

    private void givenCategory(CategoryType type) {
        when(categories.findByIdAndUserId(2L, 7L))
                .thenReturn(Optional.of(new Category(7L, "Food", type, null, null)));
    }
}
