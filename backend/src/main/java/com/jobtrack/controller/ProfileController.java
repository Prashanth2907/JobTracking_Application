package com.jobtrack.controller;

import com.jobtrack.dto.*;
import com.jobtrack.enums.Role;
import com.jobtrack.security.UserPrincipal;
import com.jobtrack.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<?> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal.getRole() == Role.RECRUITER) {
            return ResponseEntity.ok(profileService.getRecruiterProfile(principal.getId()));
        }
        return ResponseEntity.ok(profileService.getCandidateProfile(principal.getId()));
    }

    @PutMapping
    @PreAuthorize("hasRole('CANDIDATE')")
    public ResponseEntity<CandidateProfileResponse> updateCandidateProfile(
        @Valid @RequestBody CandidateProfileUpdateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(profileService.updateCandidateProfile(principal.getId(), request));
    }

    @PutMapping("/recruiter")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<RecruiterProfileResponse> updateRecruiterProfile(
        @Valid @RequestBody RecruiterProfileUpdateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(profileService.updateRecruiterProfile(principal.getId(), request));
    }

    @PostMapping(value = "/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CANDIDATE')")
    public ResponseEntity<CandidateProfileResponse> uploadResume(
        @RequestParam("file") MultipartFile file,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(profileService.uploadCandidateResume(principal.getId(), file));
    }

    @GetMapping("/resume/download")
    @PreAuthorize("hasRole('CANDIDATE')")
    public ResponseEntity<Resource> downloadOwnResume(@AuthenticationPrincipal UserPrincipal principal) {
        ProfileService.ResumeDownload download = profileService.downloadCandidateResume(principal.getId());
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + download.filename() + "\"")
            .body(download.resource());
    }

    @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadPhoto(
        @RequestParam("file") MultipartFile file,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal.getRole() == Role.RECRUITER) {
            return ResponseEntity.ok(profileService.uploadCompanyLogo(principal.getId(), file));
        }
        return ResponseEntity.ok(profileService.uploadCandidatePhoto(principal.getId(), file));
    }

    @GetMapping("/candidate/{candidateId}")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<CandidateProfileResponse> viewApplicantProfile(
        @PathVariable Long candidateId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(profileService.getCandidateProfileForRecruiter(candidateId, principal.getId()));
    }
}
