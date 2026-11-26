package com.altug.finance.recurring;

import com.altug.finance.account.Account;
import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.transaction.TransactionReferences;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RecurringRuleService {

    private final RecurringRuleRepository rules;
    private final TransactionReferences references;
    private final RecurringGenerator generator;
    private final Clock clock;

    RecurringRuleService(
            RecurringRuleRepository rules,
            TransactionReferences references,
            RecurringGenerator generator,
            Clock clock) {
        this.rules = rules;
        this.references = references;
        this.generator = generator;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<RecurringRuleResponse> list(Long userId) {
        return rules.findByUserIdOrderById(userId).stream().map(RecurringRuleResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RecurringRuleResponse get(Long userId, Long id) {
        return RecurringRuleResponse.from(find(userId, id));
    }

    public RecurringRuleResponse create(Long userId, RecurringRuleRequest request) {
        requireValidDates(request);
        references.requireOpen(references.requireAccount(userId, request.accountId()));
        references.requireMatchingCategory(userId, request.categoryId(), request.type());
        return RecurringRuleResponse.from(rules.saveAndFlush(new RecurringRule(userId, request)));
    }

    public RecurringRuleResponse update(Long userId, Long id, RecurringRuleRequest request) {
        RecurringRule rule = lock(userId, id);
        requireValidDates(request);
        Account account = references.requireAccount(userId, request.accountId());
        if (!Objects.equals(rule.getAccountId(), request.accountId())) {
            references.requireOpen(account);
        }
        references.requireMatchingCategory(userId, request.categoryId(), request.type());
        rule.update(request, LocalDate.now(clock));
        return RecurringRuleResponse.from(rules.saveAndFlush(rule));
    }

    /** Creates what is due now instead of waiting for the hourly run; never future occurrences. */
    public RunResponse run(Long userId, Long id) {
        RecurringRule rule = lock(userId, id);
        if (!rule.isActive()) {
            throw new ConflictException("The rule is paused.", "RULE_PAUSED");
        }
        references.requireOpen(references.requireAccount(userId, rule.getAccountId()));
        int created = generator.generate(id);
        return new RunResponse(created, rule.getNextRunDate());
    }

    /** Transactions already created by the rule are kept. */
    public void delete(Long userId, Long id) {
        rules.delete(find(userId, id));
    }

    private RecurringRule find(Long userId, Long id) {
        return rules.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recurring rule"));
    }

    private RecurringRule lock(Long userId, Long id) {
        find(userId, id);
        return rules.lockById(id).orElseThrow(() -> new ResourceNotFoundException("Recurring rule"));
    }

    private static void requireValidDates(RecurringRuleRequest request) {
        if (request.endDate() != null && request.endDate().isBefore(request.startDate())) {
            throw new BadRequestException("\"endDate\" must not be before \"startDate\".");
        }
        if (request.startDate().getYear() < 2000 || request.startDate().getYear() > 2100) {
            // Keeps the number of occurrences that can become due at once bounded
            throw new BadRequestException("\"startDate\" must be between 2000 and 2100.");
        }
    }
}
