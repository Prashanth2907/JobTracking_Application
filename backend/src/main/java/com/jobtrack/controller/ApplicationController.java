package com.jobtrack.controller;

import com.jobtrack.dto.*;
import com.jobtrack.enums.InterviewStatus;
import com.jobtrack.security.UserPrincipal;
import com.jobtrack.service.ApplicationService;
import com.jobtrack.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping(value = "/applications", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CANDIDATE')")
    public ResponseEntity<ApplicationResponse> apply(
        @RequestParam("jobId") Long jobId,
        @RequestParam(value = "coverLetter", required = false) String coverLetter,
        @RequestParam(value = "resume", required = false) MultipartFile resume,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(applicationService.apply(jobId, coverLetter, resume, principal.getId()));
    }

    @GetMapping("/applications/my")
    @PreAuthorize("hasRole('CANDIDATE')")
    public ResponseEntity<List<ApplicationResponse>> myApplications(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(applicationService.getMyApplications(principal.getId()));
    }

    @GetMapping("/jobs/{jobId}/applications")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<List<ApplicationResponse>> jobApplications(
        @PathVariable Long jobId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(applicationService.getJobApplications(jobId, principal.getId()));
    }

    @GetMapping("/applications/recruiter")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<List<ApplicationResponse>> allRecruiterApplications(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(applicationService.getAllRecruiterApplications(principal.getId()));
    }

    @PatchMapping("/applications/{id}/status")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<ApplicationResponse> updateStatus(
        @PathVariable Long id,
        @Valid @RequestBody ApplicationStatusUpdateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(applicationService.updateStatus(id, request, principal.getId()));
    }

    @PatchMapping("/applications/{id}/notes")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<ApplicationResponse> updateNotes(
        @PathVariable Long id,
        @RequestBody Map<String, String> body,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(applicationService.updateNotes(id, body.get("notes"), principal.getId()));
    }

    @GetMapping("/applications/{id}/resume")
    public ResponseEntity<Resource> downloadResume(
        @PathVariable Long id,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        ProfileService.ResumeDownload download = applicationService.downloadApplicationResume(id, principal.getId());
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + download.filename() + "\"")
            .body(download.resource());
    }

    @PostMapping("/applications/{applicationId}/interviews")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<InterviewResponse> scheduleInterview(
        @PathVariable Long applicationId,
        @Valid @RequestBody InterviewRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(applicationService.scheduleInterview(applicationId, request, principal.getId()));
    }

    @GetMapping("/interviews/my")
    public ResponseEntity<List<InterviewResponse>> myInterviews(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(applicationService.getMyInterviews(principal.getId(), principal.getRole()));
    }

    @PatchMapping("/interviews/{interviewId}/status")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<InterviewResponse> updateInterviewStatus(
        @PathVariable Long interviewId,
        @RequestBody Map<String, InterviewStatus> body,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(
            applicationService.updateInterviewStatus(interviewId, body.get("status"), principal.getId())
        );
    }
}
