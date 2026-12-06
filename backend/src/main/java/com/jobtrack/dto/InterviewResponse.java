package com.jobtrack.dto;

import com.jobtrack.enums.InterviewStatus;
import com.jobtrack.enums.InterviewType;
import java.time.LocalDateTime;

public record InterviewResponse(
    Long id,
    Long applicationId,
    Long jobId,
    String jobTitle,
    String companyName,
    String candidateName,
    LocalDateTime scheduledAt,
    Integer durationMinutes,
    InterviewType interviewType,
    String meetingLink,
    String location,
    String notes,
    InterviewStatus status,
    LocalDateTime createdAt
) {}
