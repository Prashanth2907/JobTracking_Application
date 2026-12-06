package com.jobtrack.controller;

import com.jobtrack.dto.SavedJobResponse;
import com.jobtrack.security.UserPrincipal;
import com.jobtrack.service.SavedJobService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/saved-jobs")
@PreAuthorize("hasRole('CANDIDATE')")
public class SavedJobController {

    private final SavedJobService savedJobService;

    public SavedJobController(SavedJobService savedJobService) {
        this.savedJobService = savedJobService;
    }

    @PostMapping("/{jobId}")
    public ResponseEntity<SavedJobResponse> saveJob(
        @PathVariable Long jobId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(savedJobService.saveJob(jobId, principal.getId()));
    }

    @DeleteMapping("/{jobId}")
    public ResponseEntity<Void> removeSavedJob(
        @PathVariable Long jobId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        savedJobService.removeSavedJob(jobId, principal.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<List<SavedJobResponse>> getSavedJobs(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(savedJobService.getSavedJobs(principal.getId()));
    }
}
