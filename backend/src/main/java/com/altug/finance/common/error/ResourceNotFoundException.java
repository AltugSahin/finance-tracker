package com.altug.finance.common.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** Also used for resources owned by another user, so that their existence is not revealed. */
public class ResourceNotFoundException extends ErrorResponseException {

    public ResourceNotFoundException(String resource) {
        super(HttpStatus.NOT_FOUND,
                ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, resource + " not found."),
                null);
    }
}
