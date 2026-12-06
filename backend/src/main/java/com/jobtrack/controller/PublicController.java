package com.jobtrack.controller;

import com.jobtrack.dto.PublicLandingResponse;
import com.jobtrack.security.UserPrincipal;
import com.jobtrack.service.JobService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final JobService jobService;

    public PublicController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping("/landing")
    public ResponseEntity<PublicLandingResponse> getLandingData(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(jobService.getPublicLandingData(userId));
    }
}
