package com.altug.finance.account;

import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.common.money.Money;
import com.altug.finance.recurring.RecurringGenerator;
import com.altug.finance.recurring.RecurringRuleRepository;
import com.altug.finance.transaction.TransactionRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AccountService {

    private static final String DUPLICATE_NAME = "An account with this name already exists.";

    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final RecurringRuleRepository recurringRules;
    private final RecurringGenerator recurringGenerator;

    AccountService(
            AccountRepository accounts,
            TransactionRepository transactions,
            RecurringRuleRepository recurringRules,
            RecurringGenerator recurringGenerator) {
        this.accounts = accounts;
        this.transactions = transactions;
        this.recurringRules = recurringRules;
        this.recurringGenerator = recurringGenerator;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> list(Long userId) {
        return accounts.findByUserIdOrderByName(userId).stream()
                .map(AccountResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse get(Long userId, Long id) {
        return AccountResponse.from(find(userId, id));
    }

    /** Computed on every call rather than stored, so it cannot drift from the transactions. */
    @Transactional(readOnly = true)
    public BalanceResponse balance(Long userId, Long id) {
        Account account = find(userId, id);
        BigDecimal balance = account.getOpeningBalance().add(transactions.netAmountByAccountId(id));
        return new BalanceResponse(id, account.getCurrency(), Money.normalize(balance));
    }

    public AccountResponse create(Long userId, CreateAccountRequest request) {
        if (accounts.existsByUserIdAndName(userId, request.name())) {
            throw new ConflictException(DUPLICATE_NAME);
        }
        Account account = new Account(
                userId,
                request.name(),
                request.type(),
                request.currency(),
                request.openingBalance());
        return save(account);
    }

    public AccountResponse update(Long userId, Long id, UpdateAccountRequest request) {
        Account account = find(userId, id);
        if (accounts.existsByUserIdAndNameAndIdNot(userId, request.name(), id)) {
            throw new ConflictException(DUPLICATE_NAME);
        }
        boolean archiving = !account.isArchived() && request.archived();
        boolean reopening = account.isArchived() && !request.archived();
        if (archiving) {
            // What is due up to now still belongs to the open account
            recurringGenerator.generateForAccount(id);
        }
        account.update(request.name(), request.type(), request.openingBalance(), request.archived());
        if (reopening) {
            recurringGenerator.skipMissedForAccount(id);
        }
        return save(account);
    }

    public void delete(Long userId, Long id) {
        Account account = find(userId, id);
        if (transactions.existsByAccountId(id)) {
            throw hasTransactions();
        }
        if (recurringRules.existsByAccountId(id)) {
            throw new ConflictException(
                    "The account has recurring rules. Delete them first, or archive the account.",
                    "ACCOUNT_HAS_RECURRING_RULES");
        }
        try {
            accounts.delete(account);
            accounts.flush();
        } catch (DataIntegrityViolationException ex) {
            // A transaction was added concurrently
            throw hasTransactions();
        }
    }

    private static ConflictException hasTransactions() {
        return new ConflictException(
                "The account has transactions and cannot be deleted. You can archive the account instead.",
                "ACCOUNT_HAS_TRANSACTIONS");
    }

    private Account find(Long userId, Long id) {
        return accounts.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account"));
    }

    private AccountResponse save(Account account) {
        try {
            return AccountResponse.from(accounts.saveAndFlush(account));
        } catch (DataIntegrityViolationException ex) {
            // Lost a race with a concurrent request using the same name
            throw new ConflictException(DUPLICATE_NAME);
        }
    }
}
