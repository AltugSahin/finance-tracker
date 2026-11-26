package com.altug.finance.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

public class EmailAlreadyUsedException extends ErrorResponseException {

    public EmailAlreadyUsedException() {
        super(HttpStatus.CONFLICT,
                ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Email is already registered."),
                null);
    }
}
