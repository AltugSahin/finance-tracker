package com.altug.finance.transaction;

import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.category.Category;
import com.altug.finance.category.CategoryRepository;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ConflictException;
import org.springframework.stereotype.Component;

/** Validates the account and category that a transaction, or a rule creating them, points to. */
@Component
public class TransactionReferences {

    private final AccountRepository accounts;
    private final CategoryRepository categories;

    TransactionReferences(AccountRepository accounts, CategoryRepository categories) {
        this.accounts = accounts;
        this.categories = categories;
    }

    public Account requireAccount(Long userId, Long accountId) {
        return accounts.findByIdAndUserId(accountId, userId)
                .orElseThrow(() -> new BadRequestException("Account not found."));
    }

    public void requireOpen(Account account) {
        if (account.isArchived()) {
            throw new ConflictException(
                    "The account is archived and does not accept new transactions.", "ACCOUNT_ARCHIVED");
        }
    }

    /** The category is optional; if given it must be the user's and of the same direction. */
    public void requireMatchingCategory(Long userId, Long categoryId, TransactionType type) {
        if (categoryId == null) {
            return;
        }
        Category category = categories.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new BadRequestException("Category not found."));
        if (!type.accepts(category.getType())) {
            throw new BadRequestException("Category type does not match the transaction type.");
        }
    }
}
