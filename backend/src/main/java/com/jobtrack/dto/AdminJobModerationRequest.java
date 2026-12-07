package com.jobtrack.dto;

import com.jobtrack.enums.JobApprovalStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminJobModerationRequest(
    @NotNull(message = "Approval status is required")
    JobApprovalStatus approvalStatus,

    @Size(max = 500, message = "Moderation notes must be under 500 characters")
    String moderationNotes
) {}
