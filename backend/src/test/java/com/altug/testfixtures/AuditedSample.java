package com.altug.testfixtures;

import com.altug.finance.common.domain.BaseEntity;
import jakarta.persistence.Entity;

@Entity
public class AuditedSample extends BaseEntity {

    private String name;

    protected AuditedSample() {
    }

    public AuditedSample(String name) {
        this.name = name;
    }

    public void rename(String name) {
        this.name = name;
    }
}
