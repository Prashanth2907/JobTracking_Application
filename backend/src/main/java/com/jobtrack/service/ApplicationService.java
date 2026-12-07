package com.jobtrack.service;

import com.jobtrack.dto.*;
import com.jobtrack.entity.*;
import com.jobtrack.enums.ApplicationStatus;
import com.jobtrack.enums.InterviewStatus;
import com.jobtrack.enums.JobApprovalStatus;
import com.jobtrack.enums.NotificationType;
import com.jobtrack.enums.Role;
import com.jobtrack.exception.BadRequestException;
import com.jobtrack.exception.DuplicateResourceException;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.*;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final InterviewRepository interviewRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;

    public ApplicationService(
        ApplicationRepository applicationRepository,
        JobRepository jobRepository,
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        InterviewRepository interviewRepository,
        FileStorageService fileStorageService,
        NotificationService notificationService
    ) {
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.interviewRepository = interviewRepository;
        this.fileStorageService = fileStorageService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ApplicationResponse apply(Long jobId, String coverLetter, MultipartFile resumeFile, Long candidateId) {
        User candidate = userRepository.findById(candidateId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidate account not found"));
        if (candidate.getRole() != Role.CANDIDATE) {
            throw new ForbiddenException("Only candidates can apply for jobs");
        }

        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));
        if (!job.isActive() || job.getApprovalStatus() != JobApprovalStatus.APPROVED) {
            throw new BadRequestException("This job listing is no longer accepting applications");
        }
        if (job.getApplicationDeadline() != null && job.getApplicationDeadline().isBefore(LocalDate.now())) {
            throw new BadRequestException("The application deadline for this job has passed");
        }
        if (applicationRepository.existsByJobIdAndCandidateId(jobId, candidateId)) {
            throw new DuplicateResourceException("You have already applied for this job");
        }

        CandidateProfile profile = candidateProfileRepository.findByUserId(candidateId)
            .orElseGet(() -> candidateProfileRepository.save(new CandidateProfile(candidate)));

        String resumeUrl;
        String resumeOriginalName;
        if (resumeFile != null && !resumeFile.isEmpty()) {
            resumeUrl = fileStorageService.storeResume(resumeFile);
            resumeOriginalName = resumeFile.getOriginalFilename();
            // Also update profile resume if candidate didn't have one yet
            if (profile.getResumeUrl() == null || profile.getResumeUrl().isBlank()) {
                profile.setResumeUrl(resumeUrl);
                profile.setResumeOriginalName(resumeOriginalName);
                candidateProfileRepository.save(profile);
            }
        } else if (profile.getResumeUrl() != null && !profile.getResumeUrl().isBlank()) {
            resumeUrl = profile.getResumeUrl();
            resumeOriginalName = profile.getResumeOriginalName();
        } else {
            throw new BadRequestException("Please upload a PDF resume or add a resume to your profile first");
        }

        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        application.setResumeUrl(resumeUrl);
        application.setResumeOriginalName(resumeOriginalName);
        application.setCoverLetter(coverLetter != null ? coverLetter.trim() : null);
        application.setStatus(ApplicationStatus.APPLIED);

        application = applicationRepository.save(application);

        notificationService.create(
            job.getRecruiter(),
            "New Application Received",
            candidate.getFullName() + " applied for " + job.getTitle(),
            NotificationType.APPLICATION_SUBMITTED,
            application.getId()
        );
        notificationService.create(
            candidate,
            "Application Submitted",
            "Your application for " + job.getTitle() + " at " + job.getCompanyName() + " was submitted.",
            NotificationType.APPLICATION_SUBMITTED,
            application.getId()
        );

        return toResponse(application, false);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getMyApplications(Long candidateId) {
        return applicationRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId)
            .stream()
            .map(app -> toResponse(app, false))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getJobApplications(Long jobId, Long recruiterId) {
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));
        if (!job.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to view applicants for this job");
        }
        return applicationRepository.findByJobIdOrderByCreatedAtDesc(jobId)
            .stream()
            .map(app -> toResponse(app, true))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getAllRecruiterApplications(Long recruiterId) {
        return applicationRepository.findByJobRecruiterIdOrderByCreatedAtDesc(recruiterId)
            .stream()
            .map(app -> toResponse(app, true))
            .toList();
    }

    @Transactional
    public ApplicationResponse updateStatus(Long applicationId, ApplicationStatusUpdateRequest request, Long recruiterId) {
        Application application = findOwnedApplication(applicationId, recruiterId);
        application.setStatus(request.status());
        if (request.recruiterNotes() != null) {
            application.setRecruiterNotes(request.recruiterNotes().trim());
        }
        application = applicationRepository.save(application);

        notificationService.create(
            application.getCandidate(),
            "Application Status Updated",
            "Your application for " + application.getJob().getTitle() + " at " + application.getJob().getCompanyName()
                + " is now " + formatStatus(request.status()) + ".",
            NotificationType.APPLICATION_STATUS_UPDATED,
            application.getId()
        );

        return toResponse(application, true);
    }

    @Transactional
    public ApplicationResponse updateNotes(Long applicationId, String notes, Long recruiterId) {
        Application application = findOwnedApplication(applicationId, recruiterId);
        application.setRecruiterNotes(notes != null ? notes.trim() : null);
        return toResponse(applicationRepository.save(application), true);
    }

    @Transactional
    public InterviewResponse scheduleInterview(Long applicationId, InterviewRequest request, Long recruiterId) {
        Application application = findOwnedApplication(applicationId, recruiterId);
        User recruiter = application.getJob().getRecruiter();

        Interview interview = new Interview();
        interview.setApplication(application);
        interview.setScheduledBy(recruiter);
        interview.setScheduledAt(request.scheduledAt());
        interview.setDurationMinutes(request.durationMinutes() != null ? request.durationMinutes() : 45);
        interview.setInterviewType(request.interviewType());
        interview.setMeetingLink(request.meetingLink());
        interview.setLocation(request.location());
        interview.setNotes(request.notes());
        interview.setStatus(InterviewStatus.SCHEDULED);
        interview = interviewRepository.save(interview);

        application.setStatus(ApplicationStatus.INTERVIEW_SCHEDULED);
        applicationRepository.save(application);

        notificationService.create(
            application.getCandidate(),
            "Interview Scheduled",
            "An interview for " + application.getJob().getTitle() + " at " + application.getJob().getCompanyName()
                + " has been scheduled.",
            NotificationType.INTERVIEW_SCHEDULED,
            application.getId()
        );

        return toInterviewResponse(interview);
    }

    @Transactional
    public InterviewResponse updateInterviewStatus(Long interviewId, InterviewStatus status, Long recruiterId) {
        Interview interview = interviewRepository.findById(interviewId)
            .orElseThrow(() -> new ResourceNotFoundException("Interview not found"));
        if (!interview.getApplication().getJob().getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You cannot modify another recruiter's interview");
        }
        interview.setStatus(status);
        return toInterviewResponse(interviewRepository.save(interview));
    }

    @Transactional(readOnly = true)
    public List<InterviewResponse> getMyInterviews(Long userId, Role role) {
        List<Interview> interviews = role == Role.RECRUITER
            ? interviewRepository.findByApplicationJobRecruiterIdOrderByScheduledAtAsc(userId)
            : interviewRepository.findByApplicationCandidateIdOrderByScheduledAtAsc(userId);
        return interviews.stream().map(this::toInterviewResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProfileService.ResumeDownload downloadApplicationResume(Long applicationId, Long requesterId) {
        Application app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        boolean isCandidate = app.getCandidate().getId().equals(requesterId);
        boolean isOwningRecruiter = app.getJob().getRecruiter().getId().equals(requesterId);
        if (!isCandidate && !isOwningRecruiter) {
            throw new ForbiddenException("You do not have permission to download this resume");
        }
        Resource resource = fileStorageService.loadResumeResource(app.getResumeUrl());
        String filename = app.getResumeOriginalName() != null ? app.getResumeOriginalName() : "applicant-resume.pdf";
        return new ProfileService.ResumeDownload(resource, filename);
    }

    public ApplicationResponse toResponse(Application app, boolean includeNotes) {
        CandidateProfile cp = candidateProfileRepository.findByUserId(app.getCandidate().getId()).orElse(null);
        List<InterviewResponse> interviewDtos = app.getInterviews() != null
            ? app.getInterviews().stream().map(this::toInterviewResponse).toList()
            : List.of();

        return new ApplicationResponse(
            app.getId(),
            app.getJob().getId(),
            app.getJob().getTitle(),
            app.getJob().getCompanyName(),
            app.getJob().getCompanyLogoUrl(),
            app.getJob().getLocation(),
            app.getJob().getWorkMode(),
            app.getJob().getEmploymentType(),
            app.getCandidate().getId(),
            app.getCandidate().getFullName(),
            app.getCandidate().getEmail(),
            cp != null ? cp.getHeadline() : null,
            cp != null ? cp.getLocation() : null,
            cp != null ? cp.getProfilePictureUrl() : null,
            app.getResumeUrl(),
            app.getResumeOriginalName(),
            app.getCoverLetter(),
            app.getStatus(),
            includeNotes ? app.getRecruiterNotes() : null,
            interviewDtos,
            app.getCreatedAt(),
            app.getUpdatedAt()
        );
    }

    public InterviewResponse toInterviewResponse(Interview i) {
        Application app = i.getApplication();
        return new InterviewResponse(
            i.getId(),
            app.getId(),
            app.getJob().getId(),
            app.getJob().getTitle(),
            app.getJob().getCompanyName(),
            app.getCandidate().getFullName(),
            i.getScheduledAt(),
            i.getDurationMinutes(),
            i.getInterviewType(),
            i.getMeetingLink(),
            i.getLocation(),
            i.getNotes(),
            i.getStatus(),
            i.getCreatedAt()
        );
    }

    private Application findOwnedApplication(Long applicationId, Long recruiterId) {
        Application application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (!application.getJob().getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to manage this application");
        }
        return application;
    }

    private String formatStatus(ApplicationStatus status) {
        return switch (status) {
            case APPLIED -> "Applied";
            case UNDER_REVIEW -> "Under Review";
            case SHORTLISTED -> "Shortlisted";
            case INTERVIEW_SCHEDULED -> "Interview Scheduled";
            case SELECTED -> "Selected";
            case REJECTED -> "Rejected";
        };
    }
}
