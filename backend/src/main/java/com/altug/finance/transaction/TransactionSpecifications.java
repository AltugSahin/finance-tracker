package com.altug.finance.transaction;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

final class TransactionSpecifications {

    private TransactionSpecifications() {
    }

    /** The user restriction is always applied; filter fields only when present. */
    static Specification<Transaction> matching(Long userId, TransactionFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("userId"), userId));
            if (filter.from() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("date"), filter.from()));
            }
            if (filter.to() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("date"), filter.to()));
            }
            if (filter.accountId() != null) {
                predicates.add(cb.equal(root.get("accountId"), filter.accountId()));
            }
            if (filter.categoryId() != null) {
                predicates.add(cb.equal(root.get("categoryId"), filter.categoryId()));
            }
            if (filter.type() != null) {
                predicates.add(cb.equal(root.get("type"), filter.type()));
            }
            if (filter.q() != null && !filter.q().isBlank()) {
                String pattern = SearchText.containsPattern(filter.q().strip());
                predicates.add(cb.or(
                        cb.like(folded(cb, root.get("description")), pattern, SearchText.ESCAPE),
                        cb.like(folded(cb, root.get("note")), pattern, SearchText.ESCAPE)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static Expression<String> folded(CriteriaBuilder cb, Expression<String> column) {
        return cb.lower(cb.function(
                "translate", String.class, column, cb.literal(SearchText.FROM), cb.literal(SearchText.TO)));
    }
}
