package com.altug.finance.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app.jwt")
public record JwtProperties(String secret, Duration accessTokenTtl) {

    @Override
    public String toString() {
        // Keep the secret out of logs
        return "JwtProperties[accessTokenTtl=" + accessTokenTtl + "]";
    }
}
