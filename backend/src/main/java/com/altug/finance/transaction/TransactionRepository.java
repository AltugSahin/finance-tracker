package com.altug.finance.transaction;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Look up transactions by user; do not use the unscoped inherited finders. */
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    boolean existsByAccountId(Long accountId);

    boolean existsByCategoryId(Long categoryId);
}
