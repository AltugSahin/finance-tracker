package com.altug.finance.importer;

import java.util.List;

/** The batch id is null when there was nothing new to import. */
public record CommitResponse(Long batchId, int imported, int skipped, List<ParsedStatement.RowError> errors) {
}
