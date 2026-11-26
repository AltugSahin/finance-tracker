package com.altug.finance.account;

import com.altug.finance.auth.CurrentUserId;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/accounts")
public class AccountController {

    private final AccountService accountService;

    AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping
    public List<AccountResponse> list(@CurrentUserId Long userId) {
        return accountService.list(userId);
    }

    @GetMapping("/{id}")
    public AccountResponse get(@CurrentUserId Long userId, @PathVariable Long id) {
        return accountService.get(userId, id);
    }

    @GetMapping("/{id}/balance")
    public BalanceResponse balance(@CurrentUserId Long userId, @PathVariable Long id) {
        return accountService.balance(userId, id);
    }

    @PostMapping
    public ResponseEntity<AccountResponse> create(
            @CurrentUserId Long userId,
            @Valid @RequestBody CreateAccountRequest request) {
        AccountResponse created = accountService.create(userId, request);
        return ResponseEntity.created(URI.create("/api/v1/accounts/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public AccountResponse update(
            @CurrentUserId Long userId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateAccountRequest request) {
        return accountService.update(userId, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@CurrentUserId Long userId, @PathVariable Long id) {
        accountService.delete(userId, id);
    }
}
