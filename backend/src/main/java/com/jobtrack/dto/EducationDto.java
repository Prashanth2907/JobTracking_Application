package com.jobtrack.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record EducationDto(
    Long id,
    @NotBlank(message = "Institution is required")
    String institution,
    @NotBlank(message = "Degree is required")
    String degree,
    String fieldOfStudy,
    LocalDate startDate,
    LocalDate endDate,
    String grade,
    String description
) {}
