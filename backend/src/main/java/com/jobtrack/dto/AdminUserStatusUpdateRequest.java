package com.jobtrack.dto;

public record AdminUserStatusUpdateRequest(
    Boolean enabled,
    Boolean blocked
) {}
