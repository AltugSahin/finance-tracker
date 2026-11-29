package com.altug.finance.transaction;

import com.altug.finance.category.Category;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class TransactionSpecifications {

    private TransactionSpecifications() {
    }

    /** The user restriction is always applied; filter fields only when present. */
    public static Specification<Transaction> matching(Long userId, TransactionFilter filter) {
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
                predicates.add(root.get("categoryId")
                        .in(categoryWithSubcategories(query, cb, userId, filter.categoryId())));
            }
            // The user restriction above also covers this: another user's rule id finds nothing
            if (filter.recurringRuleId() != null) {
                predicates.add(cb.equal(root.get("recurringRuleId"), filter.recurringRuleId()));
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

    /**
     * Ids matched by a category filter: the category itself and its subcategories. A subcategory has
     * none of its own, so it matches only itself.
     */
    private static Subquery<Long> categoryWithSubcategories(
            CriteriaQuery<?> query, CriteriaBuilder cb, Long userId, Long categoryId) {
        Subquery<Long> ids = query.subquery(Long.class);
        Root<Category> category = ids.from(Category.class);
        return ids.select(category.get("id")).where(
                cb.equal(category.get("userId"), userId),
                cb.or(
                        cb.equal(category.get("id"), categoryId),
                        cb.equal(category.get("parentId"), categoryId)));
    }

    private static Expression<String> folded(CriteriaBuilder cb, Expression<String> column) {
        return cb.lower(cb.function(
                "translate", String.class, column, cb.literal(SearchText.FROM), cb.literal(SearchText.TO)));
    }
}
