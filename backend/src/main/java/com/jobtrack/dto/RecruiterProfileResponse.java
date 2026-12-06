package com.jobtrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RecruiterProfileResponse(
    Long id,
    Long userId,
    String fullName,
    String email,
    String companyName,
    String companyDescription,
    String website,
    String companyLogoUrl,
    String industry,
    String companyLocation,
    String companySize
) {}
