package com.altug.finance.report;

import com.altug.finance.transaction.Transaction;
import com.altug.finance.transaction.TransactionFilter;
import com.altug.finance.transaction.TransactionSpecifications;
import com.altug.finance.transaction.TransactionType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Totals per account and direction. Selects with the same criteria as the transaction listing, so
 * the figures always belong to the listed transactions.
 */
@Component
class SummaryQuery {

    private final EntityManager entityManager;

    SummaryQuery(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    List<AggregateRow> totals(Long userId, TransactionFilter filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Transaction> root = query.from(Transaction.class);
        query.multiselect(
                        root.get("accountId"),
                        root.get("type"),
                        cb.sum(root.<BigDecimal>get("amount")))
                .where(TransactionSpecifications.matching(userId, filter).toPredicate(root, query, cb))
                .groupBy(root.get("accountId"), root.get("type"));
        return entityManager.createQuery(query).getResultList().stream()
                .map(row -> new AggregateRow(
                        row.get(0, Long.class), null, row.get(1, TransactionType.class), null, null,
                        row.get(2, BigDecimal.class)))
                .toList();
    }
}
