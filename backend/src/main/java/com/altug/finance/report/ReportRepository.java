package com.altug.finance.report;

import com.altug.finance.transaction.Transaction;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Read-only aggregation; the database does the summing. */
interface ReportRepository extends Repository<Transaction, Long> {

    @Query("""
            select new com.altug.finance.report.AggregateRow(
                t.accountId, t.categoryId, t.type, year(t.date), month(t.date), sum(t.amount))
            from Transaction t
            where t.userId = :userId
              and t.accountId in :accountIds
              and t.date between :from and :to
            group by t.accountId, t.categoryId, t.type, year(t.date), month(t.date)
            """)
    List<AggregateRow> aggregate(Long userId, Collection<Long> accountIds, LocalDate from, LocalDate to);
}
