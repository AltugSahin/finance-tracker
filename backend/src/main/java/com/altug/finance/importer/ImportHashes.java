package com.altug.finance.importer;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

/**
 * Fingerprints statement rows. Rows with the same date, direction, amount and description are
 * numbered in file order (first coffee, second coffee), so each of them is kept, while the same file
 * produces the same fingerprints every time.
 */
final class ImportHashes {

    private ImportHashes() {
    }

    /** Returns one hash per row, in the same order. */
    static List<String> of(List<ParsedStatement.Row> rows) {
        Map<String, Integer> seen = new HashMap<>();
        List<String> hashes = new ArrayList<>(rows.size());
        for (ParsedStatement.Row row : rows) {
            String content = String.join("\u001f",
                    row.date().toString(),
                    row.type().name(),
                    row.amount().toPlainString(),
                    row.description() == null ? "" : row.description().replaceAll("\\s+", " ").strip());
            int occurrence = seen.merge(content, 1, Integer::sum);
            hashes.add(sha256(content + "\u001f" + occurrence));
        }
        return hashes;
    }

    private static String sha256(String text) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
