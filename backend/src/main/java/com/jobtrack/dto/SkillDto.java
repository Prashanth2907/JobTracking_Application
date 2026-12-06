package com.jobtrack.dto;

import jakarta.validation.constraints.NotBlank;

public record SkillDto(
    @NotBlank(message = "Skill name is required")
    String name,
    String proficiency
) {}
