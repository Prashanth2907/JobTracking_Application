package com.jobtrack.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CandidateProfileUpdateRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120)
    String fullName,
    @Size(max = 30)
    String phone,
    @Size(max = 120)
    String location,
    @Size(max = 180)
    String headline,
    String summary,
    @Size(max = 300)
    String portfolioUrl,
    @Size(max = 300)
    String linkedinUrl,
    @Size(max = 300)
    String githubUrl,
    @Min(value = 0, message = "Experience years cannot be negative")
    Integer experienceYears,
    @Valid
    List<SkillDto> skills,
    @Valid
    List<EducationDto> educations,
    @Valid
    List<ExperienceDto> experiences
) {}
