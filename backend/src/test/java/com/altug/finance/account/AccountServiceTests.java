package com.altug.finance.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.recurring.RecurringGenerator;
import com.altug.finance.recurring.RecurringRuleRepository;
import com.altug.finance.transaction.TransactionRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

@ExtendWith(MockitoExtension.class)
class AccountServiceTests {

    @Mock
    private AccountRepository accounts;

    @Mock
    private TransactionRepository transactions;

    @Mock
    private RecurringRuleRepository recurringRules;

    @Mock
    private RecurringGenerator recurringGenerator;

    @InjectMocks
    private AccountService service;

    private final CreateAccountRequest request =
            new CreateAccountRequest("Wallet", AccountType.CASH, "try", null);

    @Test
    void createsAccountForTheGivenUser() {
        when(accounts.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        AccountResponse response = service.create(7L, request);

        assertThat(response.currency()).isEqualTo("TRY");
        assertThat(response.openingBalance()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.archived()).isFalse();
    }

    @Test
    void rejectsDuplicateNameBeforeSaving() {
        when(accounts.existsByUserIdAndName(7L, "Wallet")).thenReturn(true);

        assertThatThrownBy(() -> service.create(7L, request)).isInstanceOf(ConflictException.class);
        verify(accounts, never()).saveAndFlush(any());
    }

    @Test
    void reportsConflictWhenTheDatabaseRejectsTheName() {
        when(accounts.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("unique"));

        assertThatThrownBy(() -> service.create(7L, request)).isInstanceOf(ConflictException.class);
    }

    @Test
    void balanceIsOpeningBalancePlusNetTransactions() {
        Account account = new Account(7L, "Wallet", AccountType.CASH, "TRY", new BigDecimal("100.00"));
        when(accounts.findByIdAndUserId(1L, 7L)).thenReturn(Optional.of(account));
        when(transactions.netAmountByAccountId(1L)).thenReturn(new BigDecimal("-150.2500"));

        BalanceResponse response = service.balance(7L, 1L);

        assertThat(response.balance()).isEqualByComparingTo("-50.25");
        assertThat(response.currency()).isEqualTo("TRY");
    }

    @Test
    void doesNotDeleteAnAccountWithTransactions() {
        Account account = new Account(7L, "Wallet", AccountType.CASH, "TRY", BigDecimal.ZERO);
        when(accounts.findByIdAndUserId(1L, 7L)).thenReturn(Optional.of(account));
        when(transactions.existsByAccountId(1L)).thenReturn(true);

        assertThatThrownBy(() -> service.delete(7L, 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("archive the account");
        verify(accounts, never()).delete(any());
    }

    @Test
    void doesNotDeleteAnAccountTheUserDoesNotOwn() {
        when(accounts.findByIdAndUserId(1L, 7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(7L, 1L)).isInstanceOf(ResourceNotFoundException.class);
        verify(accounts, never()).delete(any());
    }
}
