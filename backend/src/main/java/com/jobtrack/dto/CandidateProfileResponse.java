package com.jobtrack.dto;

import java.util.List;

public record CandidateProfileResponse(
    Long id,
    Long userId,
    String fullName,
    String email,
    String phone,
    String location,
    String headline,
    String summary,
    String profilePictureUrl,
    String resumeUrl,
    String resumeOriginalName,
    String portfolioUrl,
    String linkedinUrl,
    String githubUrl,
    Integer experienceYears,
    int completionPercentage,
    List<SkillDto> skills,
    List<EducationDto> educations,
    List<ExperienceDto> experiences
) {}
