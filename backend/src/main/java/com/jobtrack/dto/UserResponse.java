package com.jobtrack.dto;

import com.jobtrack.enums.Role;
import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String fullName,
    String email,
    Role role,
    String avatarUrl,
    String companyName,
    LocalDateTime createdAt
) {}
