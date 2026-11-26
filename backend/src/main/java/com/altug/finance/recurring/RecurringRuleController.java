package com.altug.finance.recurring;

import com.altug.finance.auth.CurrentUserId;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/recurring")
public class RecurringRuleController {

    private final RecurringRuleService ruleService;

    RecurringRuleController(RecurringRuleService ruleService) {
        this.ruleService = ruleService;
    }

    @GetMapping
    public List<RecurringRuleResponse> list(@CurrentUserId Long userId) {
        return ruleService.list(userId);
    }

    @GetMapping("/{id}")
    public RecurringRuleResponse get(@CurrentUserId Long userId, @PathVariable Long id) {
        return ruleService.get(userId, id);
    }

    @PostMapping
    public ResponseEntity<RecurringRuleResponse> create(
            @CurrentUserId Long userId,
            @Valid @RequestBody RecurringRuleRequest request) {
        RecurringRuleResponse created = ruleService.create(userId, request);
        return ResponseEntity.created(URI.create("/api/v1/recurring/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public RecurringRuleResponse update(
            @CurrentUserId Long userId,
            @PathVariable Long id,
            @Valid @RequestBody RecurringRuleRequest request) {
        return ruleService.update(userId, id, request);
    }

    @PostMapping("/{id}/run")
    public RunResponse run(@CurrentUserId Long userId, @PathVariable Long id) {
        return ruleService.run(userId, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@CurrentUserId Long userId, @PathVariable Long id) {
        ruleService.delete(userId, id);
    }
}
