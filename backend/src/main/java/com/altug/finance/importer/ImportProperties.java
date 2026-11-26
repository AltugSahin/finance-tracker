package com.altug.finance.importer;

import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app.import")
public record ImportProperties(Map<String, BankProfile> profiles) {
}
