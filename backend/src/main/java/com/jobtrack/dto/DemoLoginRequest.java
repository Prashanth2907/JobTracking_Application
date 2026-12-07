package com.jobtrack.dto;

import com.jobtrack.enums.Role;
import jakarta.validation.constraints.NotNull;

public record DemoLoginRequest(
    @NotNull(message = "Demo role is required")
    Role role
) {}
