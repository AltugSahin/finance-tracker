package com.altug.finance.transaction;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/** Look up transactions by user; do not use the unscoped inherited finders. */
public interface TransactionRepository
        extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    boolean existsByAccountId(Long accountId);

    boolean existsByCategoryId(Long categoryId);

    boolean existsByAccountIdAndImportHash(Long accountId, String importHash);

    @Query("select t.importHash from Transaction t where t.accountId = :accountId and t.importHash in :hashes")
    Set<String> findImportHashes(Long accountId, Collection<String> hashes);

    @Modifying
    @Query("delete from Transaction t where t.importBatchId = :batchId and t.userId = :userId")
    int deleteImported(Long batchId, Long userId);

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
