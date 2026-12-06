package com.jobtrack.dto;

import java.util.List;
import java.util.Map;

public record RecruiterDashboardResponse(
    long totalJobsPosted,
    long activeJobListings,
    long totalApplicants,
    long shortlistedCandidates,
    long interviewScheduledCount,
    long selectedCount,
    Map<String, Long> applicationsByStatus,
    List<JobApplicantStat> applicantsPerJob,
    List<ApplicationResponse> recentApplications
) {
    public record JobApplicantStat(String jobTitle, long applicants, boolean active) {}
}
