package com.jobtrack.dto;

import com.jobtrack.enums.ApplicationStatus;
import jakarta.validation.constraints.NotNull;

public record ApplicationStatusUpdateRequest(
    @NotNull(message = "Application status is required")
    ApplicationStatus status,
    String recruiterNotes
) {}
