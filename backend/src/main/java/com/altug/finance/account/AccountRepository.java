package com.altug.finance.account;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Every query is scoped by user; do not use the unscoped inherited finders. */
public interface AccountRepository extends JpaRepository<Account, Long> {

    List<Account> findByUserIdOrderByName(Long userId);

    Optional<Account> findByIdAndUserId(Long id, Long userId);

    boolean existsByUserIdAndName(Long userId, String name);

    boolean existsByUserIdAndNameAndIdNot(Long userId, String name, Long id);
}
