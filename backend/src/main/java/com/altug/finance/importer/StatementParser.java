package com.altug.finance.importer;

import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.transaction.TransactionType;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Component;

/**
 * Turns a CSV statement into rows. A bad row is reported and skipped; only a file that cannot be
 * read at all (no header row, broken quoting, too large) is rejected.
 */
@Component
public class StatementParser {

    static final int MAX_ROWS = 5000;
    /** Statements often start with account information before the column names. */
    private static final int HEADER_SEARCH_LIMIT = 30;
    private static final int MAX_DESCRIPTION = 255;

    public ParsedStatement parse(byte[] content, BankProfile profile) {
        List<CSVRecord> records = records(decode(content, profile.fallbackCharset()), profile.delimiter());

        int headerIndex = -1;
        Header header = null;
        for (int i = 0; i < Math.min(records.size(), HEADER_SEARCH_LIMIT) && header == null; i++) {
            header = Header.find(records.get(i), profile.columns());
            headerIndex = i;
        }
        if (header == null) {
            throw new BadRequestException(
                    "No header row with the expected columns was found. Check the file and the profile.",
                    "NO_HEADER_ROW");
        }

        RowReader reader = new RowReader(header, profile);
        List<ParsedStatement.Row> rows = new ArrayList<>();
        List<ParsedStatement.RowError> errors = new ArrayList<>();
        for (CSVRecord record : records.subList(headerIndex + 1, records.size())) {
            if (isBlank(record)) {
                continue;
            }
            try {
                rows.add(reader.read(record));
            } catch (RowException ex) {
                errors.add(new ParsedStatement.RowError(
                        record.getRecordNumber(), ex.problem(), ex.getMessage()));
            }
            if (rows.size() + errors.size() > MAX_ROWS) {
                throw new BadRequestException(
                        "A statement may contain at most " + MAX_ROWS + " rows.", "TOO_MANY_ROWS");
            }
        }
        return new ParsedStatement(rows, errors);
    }

    private static String decode(byte[] content, Charset fallback) {
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(content)).toString();
        } catch (CharacterCodingException ex) {
            text = new String(content, fallback);
        }
        // Byte order mark written by some spreadsheet programs
        return text.startsWith("﻿") ? text.substring(1) : text;
    }

    private static List<CSVRecord> records(String text, char delimiter) {
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setDelimiter(delimiter)
                // Keep empty lines so that record numbers match the file
                .setIgnoreEmptyLines(false)
                .setTrim(true)
                .get();
        try (CSVParser parser = CSVParser.parse(text, format)) {
            return parser.getRecords();
        } catch (IOException | UncheckedIOException ex) {
            throw new BadRequestException("The file is not a readable CSV file.", "UNREADABLE_FILE");
        }
    }

    private static boolean isBlank(CSVRecord record) {
        return record.stream().allMatch(String::isBlank);
    }

    private static String headerKey(String name) {
        // Treat dotted and dotless i alike, so that the header's capitalisation does not matter
        return name.strip().replace('İ', 'i').replace('ı', 'i').toLowerCase(Locale.ROOT);
    }

    /** Column positions; -1 when absent. */
    private record Header(int date, int description, int amount, int debit, int credit) {

        static Header find(CSVRecord record, BankProfile.Columns columns) {
            List<String> names = record.stream().map(StatementParser::headerKey).toList();
            Header header = new Header(
                    indexOf(names, columns.date()),
                    indexOf(names, columns.description()),
                    indexOf(names, columns.amount()),
                    indexOf(names, columns.debit()),
                    indexOf(names, columns.credit()));
            boolean hasAmount = header.amount >= 0 || (header.debit >= 0 && header.credit >= 0);
            return header.date >= 0 && header.description >= 0 && hasAmount ? header : null;
        }

        private static int indexOf(List<String> names, List<String> accepted) {
            return accepted.stream()
                    .mapToInt(candidate -> names.indexOf(headerKey(candidate)))
                    .filter(index -> index >= 0)
                    .findFirst()
                    .orElse(-1);
        }
    }

    private static final class RowReader {

        private final Header header;
        private final DateTimeFormatter dates;
        private final AmountParser amounts;
        private final boolean invertSign;

        RowReader(Header header, BankProfile profile) {
            this.header = header;
            this.dates = DateTimeFormatter.ofPattern(profile.datePattern(), Locale.ROOT)
                    .withResolverStyle(ResolverStyle.STRICT);
            this.amounts = new AmountParser(profile.decimalSeparator(), profile.groupingSeparator());
            this.invertSign = profile.invertSign();
        }

        ParsedStatement.Row read(CSVRecord record) {
            LocalDate date = date(cell(record, header.date()));
            BigDecimal signed = header.amount() >= 0 ? signedAmount(record) : debitOrCredit(record);
            if (signed.signum() == 0) {
                throw new RowException(RowProblem.ZERO_AMOUNT);
            }
            return new ParsedStatement.Row(
                    record.getRecordNumber(),
                    date,
                    signed.signum() < 0 ? TransactionType.EXPENSE : TransactionType.INCOME,
                    signed.abs(),
                    description(cell(record, header.description())));
        }

        private LocalDate date(String text) {
            try {
                return LocalDate.parse(text, dates);
            } catch (DateTimeParseException ex) {
                throw new RowException(RowProblem.INVALID_DATE);
            }
        }

        private BigDecimal signedAmount(CSVRecord record) {
            String text = cell(record, header.amount());
            if (text.isEmpty()) {
                throw new RowException(RowProblem.MISSING_AMOUNT);
            }
            BigDecimal amount = amounts.parse(text);
            return invertSign ? amount.negate() : amount;
        }

        /** Debit is money out (negative), credit is money in. Exactly one of them must be set. */
        private BigDecimal debitOrCredit(CSVRecord record) {
            BigDecimal debit = optionalAmount(cell(record, header.debit()));
            BigDecimal credit = optionalAmount(cell(record, header.credit()));
            if (debit.signum() != 0 && credit.signum() != 0) {
                throw new RowException(RowProblem.DEBIT_AND_CREDIT);
            }
            if (credit.signum() < 0) {
                throw new RowException(RowProblem.NEGATIVE_CREDIT);
            }
            // Some banks already write debits with a minus sign
            return debit.signum() != 0 ? debit.abs().negate() : credit;
        }

        private BigDecimal optionalAmount(String text) {
            return text.isEmpty() ? BigDecimal.ZERO : amounts.parse(text);
        }

        private static String cell(CSVRecord record, int index) {
            // Short rows are possible; a missing cell is an empty one
            return index < record.size() ? record.get(index).strip() : "";
        }

        private static String description(String text) {
            if (text.isEmpty()) {
                return null;
            }
            return text.length() <= MAX_DESCRIPTION ? text : text.substring(0, MAX_DESCRIPTION);
        }
    }
}
