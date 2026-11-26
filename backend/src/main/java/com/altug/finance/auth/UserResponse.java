package com.altug.finance.auth;

import com.altug.finance.user.User;

public record UserResponse(Long id, String email, String displayName) {

    static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getDisplayName());
    }
}
