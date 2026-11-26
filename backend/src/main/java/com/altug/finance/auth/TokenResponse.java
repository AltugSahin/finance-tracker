package com.altug.finance.auth;

public record TokenResponse(String accessToken, String tokenType, long expiresIn) {
}
