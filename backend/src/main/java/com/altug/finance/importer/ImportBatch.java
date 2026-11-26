package com.altug.finance.importer;

import com.altug.finance.common.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** One committed statement upload, kept so that it can be undone as a whole. */
@Entity
@Table(name = "import_batches")
public class ImportBatch extends BaseEntity {

    @Column(nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false, updatable = false)
    private Long accountId;

    @Column(nullable = false, updatable = false, length = 255)
    private String fileName;

    @Column(nullable = false, updatable = false, length = 50)
    private String bankProfile;

    @Column(nullable = false, updatable = false)
    private int rowCount;

    @Column(nullable = false, updatable = false)
    private int importedCount;

    @Column(nullable = false, updatable = false)
    private int skippedCount;

    protected ImportBatch() {
    }

    ImportBatch(Long userId, Long accountId, String fileName, String bankProfile,
            int rowCount, int importedCount, int skippedCount) {
        this.userId = userId;
        this.accountId = accountId;
        this.fileName = fileName;
        this.bankProfile = bankProfile;
        this.rowCount = rowCount;
        this.importedCount = importedCount;
        this.skippedCount = skippedCount;
    }

    public Long getAccountId() {
        return accountId;
    }

    public String getFileName() {
        return fileName;
    }

    public String getBankProfile() {
        return bankProfile;
    }

    public int getRowCount() {
        return rowCount;
    }

    public int getImportedCount() {
        return importedCount;
    }

    public int getSkippedCount() {
        return skippedCount;
    }
}
