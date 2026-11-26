package com.altug.finance.common.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.altug.finance.FinanceApplication;
import com.altug.finance.TestcontainersConfiguration;
import com.altug.finance.config.JpaAuditingConfig;
import com.altug.testfixtures.AuditedSample;
import java.time.Clock;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false"
})
@EntityScan(basePackageClasses = {FinanceApplication.class, AuditedSample.class})
@Import({TestcontainersConfiguration.class, JpaAuditingConfig.class})
class BaseEntityAuditingTests {

    private static final Instant CREATED = Instant.parse("2026-01-01T10:00:00Z");
    private static final Instant UPDATED = Instant.parse("2026-01-02T10:00:00Z");

    @Autowired
    private TestEntityManager entityManager;

    @MockitoBean
    private Clock clock;

    @Test
    void setsCreatedAtOnceAndRefreshesUpdatedAt() {
        when(clock.instant()).thenReturn(CREATED);
        AuditedSample sample = entityManager.persistAndFlush(new AuditedSample("first"));

        assertThat(sample.getId()).isNotNull();
        assertThat(sample.getCreatedAt()).isEqualTo(CREATED);
        assertThat(sample.getUpdatedAt()).isEqualTo(CREATED);

        when(clock.instant()).thenReturn(UPDATED);
        sample.rename("second");
        entityManager.flush();
        entityManager.clear();

        AuditedSample reloaded = entityManager.find(AuditedSample.class, sample.getId());
        assertThat(reloaded.getCreatedAt()).isEqualTo(CREATED);
        assertThat(reloaded.getUpdatedAt()).isEqualTo(UPDATED);
    }
}
