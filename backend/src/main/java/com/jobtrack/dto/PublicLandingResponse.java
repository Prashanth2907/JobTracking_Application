package com.jobtrack.dto;

import java.util.List;

public record PublicLandingResponse(
    long activeJobsCount,
    long companiesCount,
    long totalApplicationsCount,
    long candidatesCount,
    List<CategoryCount> popularCategories,
    List<FeaturedCompany> featuredCompanies,
    List<JobResponse> latestJobs
) {
    public record CategoryCount(String category, long count) {}
    public record FeaturedCompany(
        String companyName,
        String industry,
        String location,
        String logoUrl,
        String website,
        long openRoles
    ) {}
}
