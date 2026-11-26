package com.altug.finance.account;

import com.altug.finance.common.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "accounts")
public class Account extends BaseEntity {

    @Column(nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private AccountType type;

    // Fixed at creation: changing it would silently reinterpret existing amounts
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(nullable = false, updatable = false, length = 3)
    private String currency;

    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal openingBalance;

    @Column(nullable = false)
    private boolean archived;

    protected Account() {
    }

    public Account(Long userId, String name, AccountType type, String currency, BigDecimal openingBalance) {
        this.userId = userId;
        this.name = name;
        this.type = type;
        this.currency = currency;
        this.openingBalance = openingBalance;
    }

    public void update(String name, AccountType type, BigDecimal openingBalance, boolean archived) {
        this.name = name;
        this.type = type;
        this.openingBalance = openingBalance;
        this.archived = archived;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public AccountType getType() {
        return type;
    }

    public String getCurrency() {
        return currency;
    }

    public BigDecimal getOpeningBalance() {
        return openingBalance;
    }

    public boolean isArchived() {
        return archived;
    }
}
