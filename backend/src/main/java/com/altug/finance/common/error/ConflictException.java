package com.altug.finance.common.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

public class ConflictException extends ErrorResponseException {

    public ConflictException(String detail) {
        super(HttpStatus.CONFLICT,
                ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, detail),
                null);
    }

    /** @param code stable identifier that clients can map to their own message */
    public ConflictException(String detail, String code) {
        this(detail);
        getBody().setProperty("code", code);
    }
}
