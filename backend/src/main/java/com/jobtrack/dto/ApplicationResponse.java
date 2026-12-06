package com.jobtrack.dto;

import com.jobtrack.enums.ApplicationStatus;
import com.jobtrack.enums.EmploymentType;
import com.jobtrack.enums.WorkMode;
import java.time.LocalDateTime;
import java.util.List;

public record ApplicationResponse(
    Long id,
    Long jobId,
    String jobTitle,
    String companyName,
    String companyLogoUrl,
    String jobLocation,
    WorkMode workMode,
    EmploymentType employmentType,
    Long candidateId,
    String candidateName,
    String candidateEmail,
    String candidateHeadline,
    String candidateLocation,
    String candidateAvatarUrl,
    String resumeUrl,
    String resumeOriginalName,
    String coverLetter,
    ApplicationStatus status,
    String recruiterNotes,
    List<InterviewResponse> interviews,
    LocalDateTime appliedAt,
    LocalDateTime updatedAt
) {}
