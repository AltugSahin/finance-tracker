package com.altug.finance.importer;

final class RowException extends IllegalArgumentException {

    private final RowProblem problem;

    RowException(RowProblem problem) {
        super(problem.message());
        this.problem = problem;
    }

    RowProblem problem() {
        return problem;
    }
}
