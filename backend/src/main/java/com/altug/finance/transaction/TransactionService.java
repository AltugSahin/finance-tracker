package com.altug.finance.transaction;

import com.altug.finance.account.Account;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.common.paging.PageResponse;
import java.util.Objects;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class TransactionService {

    private static final Set<String> SORTABLE = Set.of("date", "amount", "createdAt");

    private final TransactionRepository transactions;
    private final TransactionReferences references;

    TransactionService(TransactionRepository transactions, TransactionReferences references) {
        this.transactions = transactions;
        this.references = references;
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionResponse> list(Long userId, TransactionFilter filter, Pageable pageable) {
        if (filter.from() != null && filter.to() != null && filter.from().isAfter(filter.to())) {
            throw new BadRequestException("\"from\" must not be after \"to\".");
        }
        return PageResponse.from(
                transactions.findAll(TransactionSpecifications.matching(userId, filter), stableOrder(pageable)),
                TransactionResponse::from);
    }

    @Transactional(readOnly = true)
    public TransactionResponse get(Long userId, Long id) {
        return TransactionResponse.from(find(userId, id));
    }

    public TransactionResponse create(Long userId, TransactionRequest request) {
        references.requireOpen(references.requireAccount(userId, request.accountId()));
        references.requireMatchingCategory(userId, request.categoryId(), request.type());
        return TransactionResponse.from(transactions.saveAndFlush(new Transaction(userId, request)));
    }

    public TransactionResponse update(Long userId, Long id, TransactionRequest request) {
        Transaction transaction = find(userId, id);
        Account account = references.requireAccount(userId, request.accountId());
        // Existing entries of an archived account can be corrected, but none can be moved into it
        boolean moved = !Objects.equals(transaction.getAccountId(), request.accountId());
        if (moved) {
            references.requireOpen(account);
        }
        references.requireMatchingCategory(userId, request.categoryId(), request.type());
        // Import hashes are unique per account; give it up if the target already has the same one
        if (moved && transaction.getImportHash() != null
                && transactions.existsByAccountIdAndImportHash(request.accountId(), transaction.getImportHash())) {
            transaction.forgetImportHash();
        }
        transaction.apply(request);
        return TransactionResponse.from(transactions.saveAndFlush(transaction));
    }

    public void delete(Long userId, Long id) {
        transactions.delete(find(userId, id));
    }

    /** Newest first by default; the id tie-breaker keeps pages from overlapping. */
    private static Pageable stableOrder(Pageable pageable) {
        Sort sort = pageable.getSort();
        sort.forEach(order -> {
            if (!SORTABLE.contains(order.getProperty())) {
                throw new BadRequestException("Sorting is supported by date, amount and createdAt only.");
            }
        });
        if (sort.isUnsorted()) {
            sort = Sort.by(Sort.Direction.DESC, "date");
        }
        return PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                sort.and(Sort.by(Sort.Direction.DESC, "id")));
    }

    private Transaction find(Long userId, Long id) {
        return transactions.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction"));
    }
}
