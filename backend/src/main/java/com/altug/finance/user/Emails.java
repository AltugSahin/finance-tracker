package com.altug.finance.user;

import java.util.Locale;

public final class Emails {

    private Emails() {
    }

    /** Canonical form used for storage and lookup. */
    public static String normalize(String email) {
        // Locale.ROOT matters: under a Turkish locale "I" would lower-case to a dotless "ı"
        return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
    }
}
