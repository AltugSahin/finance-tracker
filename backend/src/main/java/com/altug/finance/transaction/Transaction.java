package com.altug.finance.transaction;

import com.altug.finance.common.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "transactions")
public class Transaction extends BaseEntity {

    @Column(nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false)
    private Long accountId;

    private Long categoryId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    /** Always positive; the direction is given by {@link #type}. */
    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal amount;

    @Column(name = "transaction_date", nullable = false)
    private LocalDate date;

    @Column(length = 255)
    private String description;

    @Column(length = 1000)
    private String note;

    private Long importBatchId;

    /** Identifies the statement line this came from, to skip it when imported again. */
    @Column(length = 64)
    private String importHash;

    private Long recurringRuleId;

    private LocalDate recurringDate;

    protected Transaction() {
    }

    public Transaction(Long userId, TransactionRequest request) {
        this.userId = userId;
        apply(request);
    }

    /** Replaces all editable fields. The caller validates the references first. */
    public void apply(TransactionRequest request) {
        this.accountId = request.accountId();
        this.categoryId = request.categoryId();
        this.type = request.type();
        this.amount = request.amount();
        this.date = request.date();
        this.description = request.description();
        this.note = request.note();
    }

    public void markImported(Long importBatchId, String importHash) {
        this.importBatchId = importBatchId;
        this.importHash = importHash;
    }

    public void markRecurring(Long recurringRuleId, LocalDate occurrence) {
        this.recurringRuleId = recurringRuleId;
        this.recurringDate = occurrence;
    }

    public void forgetImportHash() {
        this.importHash = null;
    }

    public Long getImportBatchId() {
        return importBatchId;
    }

    public String getImportHash() {
        return importHash;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getAccountId() {
        return accountId;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public TransactionType getType() {
        return type;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getDate() {
        return date;
    }

    public String getDescription() {
        return description;
    }

    public String getNote() {
        return note;
    }
}
