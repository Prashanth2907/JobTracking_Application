package com.jobtrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RecruiterProfileUpdateRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120)
    String fullName,

    @NotBlank(message = "Company name is required")
    @Size(max = 150)
    String companyName,

    String companyDescription,
    @Size(max = 300)
    String website,
    @Size(max = 120)
    String industry,
    @Size(max = 150)
    String companyLocation,
    @Size(max = 60)
    String companySize
) {}
