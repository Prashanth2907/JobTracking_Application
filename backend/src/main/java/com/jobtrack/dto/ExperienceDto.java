package com.jobtrack.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record ExperienceDto(
    Long id,
    @NotBlank(message = "Company name is required")
    String companyName,
    @NotBlank(message = "Job title is required")
    String jobTitle,
    String location,
    LocalDate startDate,
    LocalDate endDate,
    boolean current,
    String description
) {}
