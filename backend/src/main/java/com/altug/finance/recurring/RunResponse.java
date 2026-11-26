package com.altug.finance.recurring;

import java.time.LocalDate;

public record RunResponse(int created, LocalDate nextRunDate) {
}
