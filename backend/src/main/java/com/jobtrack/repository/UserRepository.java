package com.jobtrack.repository;

import com.jobtrack.entity.User;
import com.jobtrack.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRole(Role role);
    long countByRoleAndDemoAccountFalse(Role role);
    boolean existsByRoleAndDemoAccountFalse(Role role);
    Optional<User> findFirstByRoleAndDemoAccountTrue(Role role);
}
