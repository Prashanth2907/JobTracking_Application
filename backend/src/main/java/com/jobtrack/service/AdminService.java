package com.jobtrack.service;

import com.jobtrack.dto.*;
import com.jobtrack.entity.CandidateProfile;
import com.jobtrack.entity.Job;
import com.jobtrack.entity.RecruiterProfile;
import com.jobtrack.entity.User;
import com.jobtrack.enums.*;
import com.jobtrack.exception.BadRequestException;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final JobService jobService;
    private final ApplicationService applicationService;
    private final NotificationService notificationService;

    public AdminService(
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        JobRepository jobRepository,
        ApplicationRepository applicationRepository,
        JobService jobService,
        ApplicationService applicationService,
        NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.jobService = jobService;
        this.applicationService = applicationService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard(Long adminId) {
        long candidates = userRepository.countByRole(Role.CANDIDATE);
        long recruiters = userRepository.countByRole(Role.RECRUITER);
        long admins = userRepository.countByRole(Role.ADMIN);
        long totalJobs = jobRepository.count();
        long activeJobs = jobRepository.countByActiveTrueAndApprovalStatus(JobApprovalStatus.APPROVED);
        long pendingApprovals = jobRepository.countByApprovalStatus(JobApprovalStatus.PENDING);
        long totalApplications = applicationRepository.count();

        Map<String, Long> appBreakdown = new LinkedHashMap<>();
        for (ApplicationStatus status : ApplicationStatus.values()) {
            appBreakdown.put(status.name(), 0L);
        }
        for (Object[] row : applicationRepository.countAllByStatus()) {
            appBreakdown.put(((ApplicationStatus) row[0]).name(), (Long) row[1]);
        }

        Map<String, Long> jobApprovalBreakdown = new LinkedHashMap<>();
        for (JobApprovalStatus st : JobApprovalStatus.values()) {
            jobApprovalBreakdown.put(st.name(), jobRepository.countByApprovalStatus(st));
        }

        List<JobResponse> pendingJobs = jobRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .filter(j -> j.getApprovalStatus() == JobApprovalStatus.PENDING)
            .limit(8)
            .map(j -> jobService.toResponse(j, adminId))
            .toList();

        List<ApplicationResponse> recentApps = applicationRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .limit(8)
            .map(a -> applicationService.toResponse(a, true))
            .toList();

        return new AdminDashboardResponse(
            candidates,
            recruiters,
            admins,
            totalJobs,
            activeJobs,
            pendingApprovals,
            totalApplications,
            appBreakdown,
            jobApprovalBreakdown,
            pendingJobs,
            recentApps
        );
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(Role role, String status, String keyword) {
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (role != null) {
                predicates.add(cb.equal(root.get("role"), role));
            }
            if (status != null && !status.isBlank()) {
                switch (status.trim().toUpperCase()) {
                    case "ACTIVE" -> {
                        predicates.add(cb.isTrue(root.get("enabled")));
                        predicates.add(cb.isFalse(root.get("blocked")));
                    }
                    case "INACTIVE" -> predicates.add(cb.isFalse(root.get("enabled")));
                    case "BLOCKED" -> predicates.add(cb.isTrue(root.get("blocked")));
                    case "DEMO" -> predicates.add(cb.isTrue(root.get("demoAccount")));
                    default -> {}
                }
            }
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("fullName")), pattern),
                    cb.like(cb.lower(root.get("email")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return userRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"))
            .stream()
            .map(this::toAdminUserResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public AdminUserResponse getUserById(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        return toAdminUserResponse(user);
    }

    @Transactional
    public AdminUserResponse updateUserStatus(Long targetUserId, AdminUserStatusUpdateRequest request, Long adminId) {
        User actor = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("Administrator account not found"));
        User target = userRepository.findById(targetUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Target user account not found"));

        if (targetUserId.equals(adminId)) {
            throw new BadRequestException("You cannot deactivate or block your own administrator account");
        }
        if (actor.isDemoAccount() && !target.isDemoAccount()) {
            throw new ForbiddenException("Demo Administrator cannot modify or block real user accounts");
        }
        if (target.getRole() == Role.ADMIN && !target.isDemoAccount()) {
            throw new ForbiddenException("Primary administrator accounts cannot be modified here");
        }

        if (request.enabled() != null) {
            target.setEnabled(request.enabled());
        }
        if (request.blocked() != null) {
            target.setBlocked(request.blocked());
            if (request.blocked()) {
                target.setEnabled(false);
            }
        }
        return toAdminUserResponse(userRepository.save(target));
    }

    @Transactional(readOnly = true)
    public List<JobResponse> getAllJobs(JobApprovalStatus approvalStatus, String keyword, Long adminId) {
        return jobRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .filter(j -> approvalStatus == null || j.getApprovalStatus() == approvalStatus)
            .filter(j -> {
                if (keyword == null || keyword.isBlank()) return true;
                String q = keyword.trim().toLowerCase();
                return j.getTitle().toLowerCase().contains(q)
                    || j.getCompanyName().toLowerCase().contains(q)
                    || j.getLocation().toLowerCase().contains(q);
            })
            .map(j -> jobService.toResponse(j, adminId))
            .toList();
    }

    @Transactional
    public JobResponse moderateJob(Long jobId, AdminJobModerationRequest request, Long adminId) {
        User actor = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("Administrator not found"));
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));

        if (actor.isDemoAccount() && !job.getRecruiter().isDemoAccount()) {
            throw new ForbiddenException("Demo Administrator cannot moderate real recruiters' job postings");
        }

        job.setApprovalStatus(request.approvalStatus());
        job.setModerationNotes(request.moderationNotes() != null ? request.moderationNotes().trim() : null);

        if (request.approvalStatus() == JobApprovalStatus.REJECTED) {
            job.setActive(false);
        } else if (request.approvalStatus() == JobApprovalStatus.APPROVED) {
            job.setActive(true);
        }

        Job saved = jobRepository.save(job);
        notificationService.create(
            job.getRecruiter(),
            "Job Moderation Update",
            "Your job \"" + job.getTitle() + "\" was marked as " + request.approvalStatus().name() + " by an administrator.",
            NotificationType.SYSTEM,
            job.getId()
        );
        return jobService.toResponse(saved, adminId);
    }

    @Transactional
    public JobResponse toggleJobActive(Long jobId, boolean active, Long adminId) {
        User actor = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("Administrator not found"));
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));

        if (actor.isDemoAccount() && !job.getRecruiter().isDemoAccount()) {
            throw new ForbiddenException("Demo Administrator cannot modify real recruiters' job postings");
        }
        job.setActive(active);
        return jobService.toResponse(jobRepository.save(job), adminId);
    }

    @Transactional
    public void deleteJob(Long jobId, Long adminId) {
        User actor = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("Administrator not found"));
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));

        if (actor.isDemoAccount() && !job.getRecruiter().isDemoAccount()) {
            throw new ForbiddenException("Demo Administrator cannot delete real recruiters' job postings");
        }
        jobRepository.delete(job);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getAllApplications(ApplicationStatus status) {
        return applicationRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .filter(a -> status == null || a.getStatus() == status)
            .map(a -> applicationService.toResponse(a, true))
            .toList();
    }

    private AdminUserResponse toAdminUserResponse(User u) {
        String companyName = null;
        String location = null;
        String headlineOrIndustry = null;
        long activityCount = 0;

        if (u.getRole() == Role.CANDIDATE) {
            CandidateProfile cp = candidateProfileRepository.findByUserId(u.getId()).orElse(null);
            if (cp != null) {
                location = cp.getLocation();
                headlineOrIndustry = cp.getHeadline();
            }
            activityCount = applicationRepository.countByCandidateId(u.getId());
        } else if (u.getRole() == Role.RECRUITER) {
            RecruiterProfile rp = recruiterProfileRepository.findByUserId(u.getId()).orElse(null);
            if (rp != null) {
                companyName = rp.getCompanyName();
                location = rp.getCompanyLocation();
                headlineOrIndustry = rp.getIndustry();
            }
            activityCount = jobRepository.countByRecruiterId(u.getId());
        }

        return new AdminUserResponse(
            u.getId(),
            u.getFullName(),
            u.getEmail(),
            u.getRole(),
            u.isEnabled(),
            u.isBlocked(),
            u.isDemoAccount(),
            companyName,
            location,
            headlineOrIndustry,
            activityCount,
            u.getCreatedAt(),
            u.getUpdatedAt()
        );
    }
}
