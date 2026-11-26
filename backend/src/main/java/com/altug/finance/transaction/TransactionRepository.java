package com.altug.finance.transaction;

import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

/** Look up transactions by user; do not use the unscoped inherited finders. */
public interface TransactionRepository
        extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    boolean existsByAccountId(Long accountId);

    boolean existsByCategoryId(Long categoryId);

    /** Income minus expenses of one account; zero without transactions. The caller checks ownership. */
    @Query("""
            select coalesce(sum(case
                when t.type = com.altug.finance.transaction.TransactionType.INCOME then t.amount
                else -t.amount
            end), 0)
            from Transaction t
            where t.accountId = :accountId
            """)
    BigDecimal netAmountByAccountId(Long accountId);
}
