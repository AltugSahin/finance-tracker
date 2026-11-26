ALTER TABLE transactions
    ADD COLUMN recurring_rule_id BIGINT REFERENCES recurring_rules (id) ON DELETE SET NULL,
    -- The scheduled day this came from; the transaction's own date may be edited later
    ADD COLUMN recurring_date    DATE,
    ADD CONSTRAINT uk_transactions_rule_occurrence UNIQUE (recurring_rule_id, recurring_date);
