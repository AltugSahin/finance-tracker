package com.altug.finance.account;

import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AccountService {

    private static final String DUPLICATE_NAME = "An account with this name already exists.";

    private final AccountRepository accounts;

    AccountService(AccountRepository accounts) {
        this.accounts = accounts;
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
        account.update(request.name(), request.type(), request.openingBalance(), request.archived());
        return save(account);
    }

    public void delete(Long userId, Long id) {
        accounts.delete(find(userId, id));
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
