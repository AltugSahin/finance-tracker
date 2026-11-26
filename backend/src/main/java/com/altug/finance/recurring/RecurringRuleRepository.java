package com.altug.finance.recurring;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** Look up rules by user; do not use the unscoped inherited finders. */
public interface RecurringRuleRepository extends JpaRepository<RecurringRule, Long> {

    List<RecurringRule> findByUserIdOrderById(Long userId);

    Optional<RecurringRule> findByIdAndUserId(Long id, Long userId);

    boolean existsByAccountId(Long accountId);

    boolean existsByCategoryId(Long categoryId);

    /** Locks the row so that the generator and an edit cannot overwrite each other's changes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RecurringRule r where r.id = :id")
    Optional<RecurringRule> lockById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RecurringRule r where r.accountId = :accountId and r.active order by r.id")
    List<RecurringRule> lockActiveByAccountId(Long accountId);

    @Query("select r.id from RecurringRule r where r.active and r.nextRunDate <= :today order by r.id")
    List<Long> findDueIds(LocalDate today);
}
