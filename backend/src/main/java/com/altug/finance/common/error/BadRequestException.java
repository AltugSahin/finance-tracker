package com.altug.finance.common.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** A well-formed request that breaks a business rule, such as an unusable reference. */
public class BadRequestException extends ErrorResponseException {

    public BadRequestException(String detail) {
        super(HttpStatus.BAD_REQUEST,
                ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail),
                null);
    }

    /** @param code stable identifier that clients can map to their own message */
    public BadRequestException(String detail, String code) {
        this(detail);
        getBody().setProperty("code", code);
    }
}
