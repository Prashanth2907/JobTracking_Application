package com.jobtrack.dto;

import com.jobtrack.enums.EmploymentType;
import com.jobtrack.enums.ExperienceLevel;
import com.jobtrack.enums.WorkMode;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record JobRequest(
    @NotBlank(message = "Job title is required")
    @Size(max = 180, message = "Job title must be under 180 characters")
    String title,

    @Size(max = 150, message = "Company name must be under 150 characters")
    String companyName,

    @NotBlank(message = "Location is required")
    @Size(max = 150, message = "Location must be under 150 characters")
    String location,

    @NotNull(message = "Work mode is required")
    WorkMode workMode,

    @NotNull(message = "Employment type is required")
    EmploymentType employmentType,

    @NotNull(message = "Experience level is required")
    ExperienceLevel experienceLevel,

    @NotBlank(message = "Category is required")
    @Size(max = 80, message = "Category must be under 80 characters")
    String category,

    @DecimalMin(value = "0.0", message = "Minimum salary cannot be negative")
    BigDecimal salaryMin,

    @DecimalMin(value = "0.0", message = "Maximum salary cannot be negative")
    BigDecimal salaryMax,

    String salaryCurrency,

    List<String> requiredSkills,

    @NotBlank(message = "Job description is required")
    String description,

    String responsibilities,
    String requirements,
    LocalDate applicationDeadline,
    Boolean active
) {}
