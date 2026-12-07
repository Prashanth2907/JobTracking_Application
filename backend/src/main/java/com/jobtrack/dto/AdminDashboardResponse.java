package com.jobtrack.dto;

import java.util.List;
import java.util.Map;

public record AdminDashboardResponse(
    long totalCandidates,
    long totalRecruiters,
    long totalAdmins,
    long totalJobs,
    long activeJobs,
    long pendingJobApprovals,
    long totalApplications,
    Map<String, Long> applicationsByStatus,
    Map<String, Long> jobsByApprovalStatus,
    List<JobResponse> pendingJobs,
    List<ApplicationResponse> recentApplications
) {}
