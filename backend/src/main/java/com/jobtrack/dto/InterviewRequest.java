package com.jobtrack.dto;

import com.jobtrack.enums.InterviewStatus;
import com.jobtrack.enums.InterviewType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public record InterviewRequest(
    @NotNull(message = "Interview date and time is required")
    LocalDateTime scheduledAt,

    @Min(value = 15, message = "Duration must be at least 15 minutes")
    Integer durationMinutes,

    @NotNull(message = "Interview type is required")
    InterviewType interviewType,

    String meetingLink,
    String location,
    String notes
) {}
