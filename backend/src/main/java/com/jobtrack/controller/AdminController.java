package com.jobtrack.controller;

import com.jobtrack.dto.*;
import com.jobtrack.enums.ApplicationStatus;
import com.jobtrack.enums.JobApprovalStatus;
import com.jobtrack.enums.Role;
import com.jobtrack.security.UserPrincipal;
import com.jobtrack.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> getDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(adminService.getDashboard(principal.getId()));
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> getUsers(
        @RequestParam(required = false) Role role,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String keyword
    ) {
        return ResponseEntity.ok(adminService.getUsers(role, status, keyword));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<AdminUserResponse> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUserById(id));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<AdminUserResponse> updateUserStatus(
        @PathVariable Long id,
        @RequestBody AdminUserStatusUpdateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(adminService.updateUserStatus(id, request, principal.getId()));
    }

    @GetMapping("/jobs")
    public ResponseEntity<List<JobResponse>> getAllJobs(
        @RequestParam(required = false) JobApprovalStatus approvalStatus,
        @RequestParam(required = false) String keyword,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(adminService.getAllJobs(approvalStatus, keyword, principal.getId()));
    }

    @PatchMapping("/jobs/{id}/moderation")
    public ResponseEntity<JobResponse> moderateJob(
        @PathVariable Long id,
        @Valid @RequestBody AdminJobModerationRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(adminService.moderateJob(id, request, principal.getId()));
    }

    @PatchMapping("/jobs/{id}/status")
    public ResponseEntity<JobResponse> toggleJobActive(
        @PathVariable Long id,
        @RequestBody Map<String, Boolean> body,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        boolean active = Boolean.TRUE.equals(body.get("active"));
        return ResponseEntity.ok(adminService.toggleJobActive(id, active, principal.getId()));
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<Void> deleteJob(
        @PathVariable Long id,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        adminService.deleteJob(id, principal.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/applications")
    public ResponseEntity<List<ApplicationResponse>> getAllApplications(
        @RequestParam(required = false) ApplicationStatus status
    ) {
        return ResponseEntity.ok(adminService.getAllApplications(status));
    }
}
