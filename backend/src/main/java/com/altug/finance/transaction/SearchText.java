package com.altug.finance.transaction;

import java.util.Locale;

/**
 * Case folding for text search that also works for Turkish. All of "I", "ı", "İ" and "i" are
 * treated as the same letter, so a search succeeds whichever keyboard layout was used. The same
 * character mapping is applied in the database and in Java.
 */
final class SearchText {

    static final String FROM = "IıİÇĞÖŞÜ";
    static final String TO = "iiiçğöşü";
    static final char ESCAPE = '\\';

    private SearchText() {
    }

    /** A LIKE pattern matching text that contains {@code term} literally. */
    static String containsPattern(String term) {
        StringBuilder pattern = new StringBuilder("%");
        for (char c : fold(term).toCharArray()) {
            if (c == '%' || c == '_' || c == ESCAPE) {
                pattern.append(ESCAPE);
            }
            pattern.append(c);
        }
        return pattern.append('%').toString();
    }

    private static String fold(String text) {
        StringBuilder mapped = new StringBuilder(text);
        for (int i = 0; i < mapped.length(); i++) {
            int index = FROM.indexOf(mapped.charAt(i));
            if (index >= 0) {
                mapped.setCharAt(i, TO.charAt(index));
            }
        }
        return mapped.toString().toLowerCase(Locale.ROOT);
    }
}
