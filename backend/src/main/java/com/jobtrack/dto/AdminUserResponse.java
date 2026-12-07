package com.jobtrack.dto;

import com.jobtrack.enums.Role;
import java.time.LocalDateTime;

public record AdminUserResponse(
    Long id,
    String fullName,
    String email,
    Role role,
    boolean enabled,
    boolean blocked,
    boolean demoAccount,
    String companyName,
    String location,
    String headlineOrIndustry,
    long activityCount,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
