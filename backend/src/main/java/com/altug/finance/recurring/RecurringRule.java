package com.altug.finance.recurring;

import com.altug.finance.common.domain.BaseEntity;
import com.altug.finance.transaction.TransactionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A template for transactions that repeat, such as rent or a salary. */
@Entity
@Table(name = "recurring_rules")
public class RecurringRule extends BaseEntity {

    @Column(nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false)
    private Long accountId;

    private Long categoryId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal amount;

    @Column(length = 255)
    private String description;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private Frequency frequency;

    @Column(name = "interval_count", nullable = false)
    private int interval;

    @Column(nullable = false)
    private LocalDate startDate;

    private LocalDate endDate;

    private LocalDate nextRunDate;

    /** The latest occurrence already turned into a transaction. */
    private LocalDate lastRunDate;

    @Column(nullable = false)
    private boolean active;

    protected RecurringRule() {
    }

    RecurringRule(Long userId, RecurringRuleRequest request) {
        this.userId = userId;
        copyTemplate(request);
        this.active = request.active() == null || request.active();
        // A start date in the past is intentional: those occurrences are still due
        this.nextRunDate = request.schedule().nextOnOrAfter(request.startDate()).orElse(null);
    }

    /**
     * Replaces the rule. The next run is only recalculated when the schedule changes or a paused rule
     * is resumed, and never moves back onto an occurrence that already ran. Occurrences that fell
     * into a pause are skipped.
     */
    void update(RecurringRuleRequest request, LocalDate today) {
        boolean resumed = !active && Boolean.TRUE.equals(request.active());
        boolean rescheduled = !schedule().equals(request.schedule());
        copyTemplate(request);
        if (request.active() != null) {
            active = request.active();
        }
        if (resumed || rescheduled) {
            LocalDate earliest = lastRunDate == null ? startDate : lastRunDate.plusDays(1);
            if (resumed && today.isAfter(earliest)) {
                earliest = today;
            }
            nextRunDate = schedule().nextOnOrAfter(earliest).orElse(null);
        }
    }

    /** Records that the due occurrence has been handled and moves on to the following one. */
    void advance() {
        lastRunDate = nextRunDate;
        nextRunDate = schedule().nextOnOrAfter(lastRunDate.plusDays(1)).orElse(null);
    }

    private void copyTemplate(RecurringRuleRequest request) {
        this.accountId = request.accountId();
        this.categoryId = request.categoryId();
        this.type = request.type();
        this.amount = request.amount();
        this.description = request.description();
        this.frequency = request.frequency();
        this.interval = request.interval();
        this.startDate = request.startDate();
        this.endDate = request.endDate();
    }

    private Schedule schedule() {
        return new Schedule(startDate, frequency, interval, endDate);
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

    public String getDescription() {
        return description;
    }

    public Frequency getFrequency() {
        return frequency;
    }

    public int getInterval() {
        return interval;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public LocalDate getNextRunDate() {
        return nextRunDate;
    }

    public boolean isActive() {
        return active;
    }
}
