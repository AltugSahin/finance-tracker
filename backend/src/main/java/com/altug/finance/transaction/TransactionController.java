package com.altug.finance.transaction;

import com.altug.finance.auth.CurrentUserId;
import com.altug.finance.common.paging.PageResponse;
import jakarta.validation.Valid;
import java.net.URI;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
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
@RequestMapping("/api/v1/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public PageResponse<TransactionResponse> list(
            @CurrentUserId Long userId,
            @ParameterObject TransactionFilter filter,
            @ParameterObject Pageable pageable) {
        return transactionService.list(userId, filter, pageable);
    }

    @GetMapping("/{id}")
    public TransactionResponse get(@CurrentUserId Long userId, @PathVariable Long id) {
        return transactionService.get(userId, id);
    }

    @PostMapping
    public ResponseEntity<TransactionResponse> create(
            @CurrentUserId Long userId,
            @Valid @RequestBody TransactionRequest request) {
        TransactionResponse created = transactionService.create(userId, request);
        return ResponseEntity.created(URI.create("/api/v1/transactions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public TransactionResponse update(
            @CurrentUserId Long userId,
            @PathVariable Long id,
            @Valid @RequestBody TransactionRequest request) {
        return transactionService.update(userId, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@CurrentUserId Long userId, @PathVariable Long id) {
        transactionService.delete(userId, id);
    }
}
