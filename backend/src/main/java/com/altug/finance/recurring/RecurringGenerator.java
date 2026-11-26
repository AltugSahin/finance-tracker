package com.altug.finance.recurring;

import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.transaction.Transaction;
import com.altug.finance.transaction.TransactionRepository;
import com.altug.finance.transaction.TransactionRequest;
import java.time.Clock;
import java.time.LocalDate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Turns due occurrences into transactions, including ones missed while the application was not
 * running. Safe to run repeatedly: a rule moves past an occurrence in the same database transaction
 * that creates it, and a deleted transaction is therefore not created again. Occurrences of an
 * archived account are skipped, not postponed.
 */
@Service
@Transactional
public class RecurringGenerator {

    private final RecurringRuleRepository rules;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final Clock clock;

    RecurringGenerator(
            RecurringRuleRepository rules,
            AccountRepository accounts,
            TransactionRepository transactions,
            Clock clock) {
        this.rules = rules;
        this.accounts = accounts;
        this.transactions = transactions;
        this.clock = clock;
    }

    /** Returns the number of transactions created. */
    public int generate(Long ruleId) {
        return rules.lockById(ruleId).map(this::generateDue).orElse(0);
    }

    /** Call while the account is still open, right before archiving it. */
    public void generateForAccount(Long accountId) {
        rules.lockActiveByAccountId(accountId).forEach(this::generateDue);
    }

    /** Call when an account is reopened: what fell due while it was archived is dropped. */
    public void skipMissedForAccount(Long accountId) {
        LocalDate today = LocalDate.now(clock);
        for (RecurringRule rule : rules.lockActiveByAccountId(accountId)) {
            while (rule.getNextRunDate() != null && rule.getNextRunDate().isBefore(today)) {
                rule.advance();
            }
        }
    }

    private int generateDue(RecurringRule rule) {
        if (!rule.isActive()) {
            return 0;
        }
        LocalDate today = LocalDate.now(clock);
        boolean open = !accounts.findById(rule.getAccountId()).map(Account::isArchived).orElseThrow();
        int created = 0;
        while (rule.getNextRunDate() != null && !rule.getNextRunDate().isAfter(today)) {
            if (open) {
                create(rule, rule.getNextRunDate());
                created++;
            }
            rule.advance();
        }
        return created;
    }

    private void create(RecurringRule rule, LocalDate date) {
        Transaction transaction = new Transaction(rule.getUserId(), new TransactionRequest(
                rule.getAccountId(),
                rule.getCategoryId(),
                rule.getType(),
                rule.getAmount(),
                date,
                rule.getDescription(),
                null));
        transaction.markRecurring(rule.getId(), date);
        transactions.save(transaction);
    }
}
