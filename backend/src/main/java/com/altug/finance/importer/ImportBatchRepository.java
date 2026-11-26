package com.altug.finance.importer;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Every query is scoped by user; do not use the unscoped inherited finders. */
interface ImportBatchRepository extends JpaRepository<ImportBatch, Long> {

    List<ImportBatch> findByUserIdOrderByIdDesc(Long userId);

    Optional<ImportBatch> findByIdAndUserId(Long id, Long userId);
}
