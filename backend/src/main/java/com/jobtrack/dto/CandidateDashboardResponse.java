package com.jobtrack.dto;

import java.util.List;
import java.util.Map;

public record CandidateDashboardResponse(
    int profileCompletionPercentage,
    long totalApplications,
    long underReviewCount,
    long shortlistedCount,
    long interviewScheduledCount,
    long selectedCount,
    long rejectedCount,
    long savedJobsCount,
    Map<String, Long> statusBreakdown,
    List<ApplicationResponse> recentApplications,
    List<InterviewResponse> upcomingInterviews
) {}
