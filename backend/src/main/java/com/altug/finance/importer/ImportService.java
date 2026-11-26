package com.altug.finance.importer;

import com.altug.finance.account.Account;
import com.altug.finance.account.AccountRepository;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.transaction.Transaction;
import com.altug.finance.transaction.TransactionRepository;
import com.altug.finance.transaction.TransactionRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nothing is stored between preview and commit: the client sends the file again, and it is parsed
 * and checked for duplicates again.
 */
@Service
@Transactional
public class ImportService {

    private static final int MAX_FILE_NAME = 255;

    private final StatementParser parser;
    private final ImportProperties properties;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final ImportBatchRepository batches;

    ImportService(
            StatementParser parser,
            ImportProperties properties,
            AccountRepository accounts,
            TransactionRepository transactions,
            ImportBatchRepository batches) {
        this.parser = parser;
        this.properties = properties;
        this.accounts = accounts;
        this.transactions = transactions;
        this.batches = batches;
    }

    public List<String> profiles() {
        return properties.profiles().keySet().stream().sorted().toList();
    }

    @Transactional(readOnly = true)
    public PreviewResponse preview(Long userId, Long accountId, String profile, byte[] content) {
        Analysis analysis = analyze(userId, accountId, profile, content);
        List<PreviewResponse.Row> rows = IntStream.range(0, analysis.rows().size())
                .mapToObj(i -> {
                    ParsedStatement.Row row = analysis.rows().get(i);
                    return new PreviewResponse.Row(row.row(), row.date(), row.type(), row.amount(),
                            row.description(), analysis.isDuplicate(i));
                })
                .toList();
        int duplicates = (int) rows.stream().filter(PreviewResponse.Row::duplicate).count();
        return new PreviewResponse(rows.size() - duplicates, duplicates, rows, analysis.errors());
    }

    public CommitResponse commit(
            Long userId, Long accountId, String profile, String fileName, byte[] content) {
        Analysis analysis = analyze(userId, accountId, profile, content);
        List<Integer> fresh = IntStream.range(0, analysis.rows().size())
                .filter(i -> !analysis.isDuplicate(i))
                .boxed()
                .toList();
        int skipped = analysis.rows().size() - fresh.size();
        if (fresh.isEmpty()) {
            return new CommitResponse(null, 0, skipped, analysis.errors());
        }

        ImportBatch batch = batches.save(new ImportBatch(userId, accountId, fileName(fileName), profile,
                analysis.rows().size() + analysis.errors().size(), fresh.size(), skipped));
        List<Transaction> imported = new ArrayList<>();
        for (int i : fresh) {
            ParsedStatement.Row row = analysis.rows().get(i);
            Transaction transaction = new Transaction(userId, new TransactionRequest(
                    accountId, null, row.type(), row.amount(), row.date(), row.description(), null));
            transaction.markImported(batch.getId(), analysis.hashes().get(i));
            imported.add(transaction);
        }
        try {
            transactions.saveAllAndFlush(imported);
        } catch (DataIntegrityViolationException ex) {
            // The unique hash rejected a concurrent import of the same rows; nothing is kept
            throw new ConflictException("These rows are being imported already. Try again.");
        }
        return new CommitResponse(batch.getId(), fresh.size(), skipped, analysis.errors());
    }

    @Transactional(readOnly = true)
    public List<BatchResponse> list(Long userId) {
        return batches.findByUserIdOrderByIdDesc(userId).stream().map(BatchResponse::from).toList();
    }

    /** Deletes the batch's transactions, including ones edited since the import. */
    public void undo(Long userId, Long batchId) {
        ImportBatch batch = batches.findByIdAndUserId(batchId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Import"));
        transactions.deleteImported(batchId, userId);
        batches.delete(batch);
    }

    private Analysis analyze(Long userId, Long accountId, String profileName, byte[] content) {
        Account account = accounts.findByIdAndUserId(accountId, userId)
                .orElseThrow(() -> new BadRequestException("Account not found."));
        if (account.isArchived()) {
            throw new ConflictException(
                    "The account is archived and does not accept new transactions.", "ACCOUNT_ARCHIVED");
        }
        BankProfile profile = properties.profiles().get(profileName);
        if (profile == null) {
            throw new BadRequestException("Unknown import profile.");
        }
        ParsedStatement statement = parser.parse(content, profile);
        List<String> hashes = ImportHashes.of(statement.rows());
        Set<String> existing = hashes.isEmpty()
                ? Set.of()
                : transactions.findImportHashes(accountId, hashes);
        return new Analysis(statement.rows(), statement.errors(), hashes, existing);
    }

    private static String fileName(String original) {
        if (original == null || original.isBlank()) {
            return "statement.csv";
        }
        // Some clients send a full path
        String name = original.substring(Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\')) + 1);
        return name.length() <= MAX_FILE_NAME ? name : name.substring(0, MAX_FILE_NAME);
    }

    private record Analysis(
            List<ParsedStatement.Row> rows,
            List<ParsedStatement.RowError> errors,
            List<String> hashes,
            Set<String> existing) {

        boolean isDuplicate(int index) {
            return existing.contains(hashes.get(index));
        }
    }
}
