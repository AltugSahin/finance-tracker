package com.altug.finance.importer;

import java.time.Instant;

public record BatchResponse(
        Long id,
        Long accountId,
        String fileName,
        String profile,
        int rowCount,
        int imported,
        int skipped,
        Instant createdAt) {

    static BatchResponse from(ImportBatch batch) {
        return new BatchResponse(
                batch.getId(),
                batch.getAccountId(),
                batch.getFileName(),
                batch.getBankProfile(),
                batch.getRowCount(),
                batch.getImportedCount(),
                batch.getSkippedCount(),
                batch.getCreatedAt());
    }
}
