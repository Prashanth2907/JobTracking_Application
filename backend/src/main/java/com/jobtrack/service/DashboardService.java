package com.jobtrack.service;

import com.jobtrack.dto.*;
import com.jobtrack.entity.CandidateProfile;
import com.jobtrack.entity.Job;
import com.jobtrack.enums.ApplicationStatus;
import com.jobtrack.enums.InterviewStatus;
import com.jobtrack.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final JobRepository jobRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final InterviewRepository interviewRepository;
    private final ProfileService profileService;
    private final ApplicationService applicationService;

    public DashboardService(
        ApplicationRepository applicationRepository,
        SavedJobRepository savedJobRepository,
        JobRepository jobRepository,
        CandidateProfileRepository candidateProfileRepository,
        InterviewRepository interviewRepository,
        ProfileService profileService,
        ApplicationService applicationService
    ) {
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
        this.jobRepository = jobRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.interviewRepository = interviewRepository;
        this.profileService = profileService;
        this.applicationService = applicationService;
    }

    @Transactional(readOnly = true)
    public CandidateDashboardResponse getCandidateDashboard(Long candidateId) {
        CandidateProfile profile = candidateProfileRepository.findByUserId(candidateId).orElse(null);
        int completion = profile != null ? profileService.calculateCompletionPercentage(profile) : 15;

        long total = applicationRepository.countByCandidateId(candidateId);
        long underReview = applicationRepository.countByCandidateIdAndStatus(candidateId, ApplicationStatus.UNDER_REVIEW);
        long shortlisted = applicationRepository.countByCandidateIdAndStatus(candidateId, ApplicationStatus.SHORTLISTED);
        long interviewScheduled = applicationRepository.countByCandidateIdAndStatus(candidateId, ApplicationStatus.INTERVIEW_SCHEDULED);
        long selected = applicationRepository.countByCandidateIdAndStatus(candidateId, ApplicationStatus.SELECTED);
        long rejected = applicationRepository.countByCandidateIdAndStatus(candidateId, ApplicationStatus.REJECTED);
        long saved = savedJobRepository.countByCandidateId(candidateId);

        Map<String, Long> breakdown = initStatusMap();
        for (Object[] row : applicationRepository.countByStatusForCandidate(candidateId)) {
            breakdown.put(((ApplicationStatus) row[0]).name(), (Long) row[1]);
        }

        List<ApplicationResponse> recent = applicationRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId)
            .stream()
            .limit(5)
            .map(a -> applicationService.toResponse(a, false))
            .toList();

        List<InterviewResponse> upcomingInterviews = interviewRepository
            .findByApplicationCandidateIdOrderByScheduledAtAsc(candidateId)
            .stream()
            .filter(i -> i.getStatus() == InterviewStatus.SCHEDULED && i.getScheduledAt().isAfter(LocalDateTime.now().minusHours(2)))
            .limit(5)
            .map(applicationService::toInterviewResponse)
            .toList();

        return new CandidateDashboardResponse(
            completion,
            total,
            underReview,
            shortlisted,
            interviewScheduled,
            selected,
            rejected,
            saved,
            breakdown,
            recent,
            upcomingInterviews
        );
    }

    @Transactional(readOnly = true)
    public RecruiterDashboardResponse getRecruiterDashboard(Long recruiterId) {
        long totalJobs = jobRepository.countByRecruiterId(recruiterId);
        long activeJobs = jobRepository.countByRecruiterIdAndActiveTrue(recruiterId);
        long totalApplicants = applicationRepository.countByJobRecruiterId(recruiterId);
        long shortlisted = applicationRepository.countByJobRecruiterIdAndStatus(recruiterId, ApplicationStatus.SHORTLISTED);
        long interviewScheduled = applicationRepository.countByJobRecruiterIdAndStatus(recruiterId, ApplicationStatus.INTERVIEW_SCHEDULED);
        long selected = applicationRepository.countByJobRecruiterIdAndStatus(recruiterId, ApplicationStatus.SELECTED);

        Map<String, Long> byStatus = initStatusMap();
        for (Object[] row : applicationRepository.countByStatusForRecruiter(recruiterId)) {
            byStatus.put(((ApplicationStatus) row[0]).name(), (Long) row[1]);
        }

        List<Job> jobs = jobRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiterId);
        List<RecruiterDashboardResponse.JobApplicantStat> perJob = jobs.stream()
            .limit(8)
            .map(j -> new RecruiterDashboardResponse.JobApplicantStat(
                j.getTitle().length() > 26 ? j.getTitle().substring(0, 24) + "..." : j.getTitle(),
                applicationRepository.countByJobId(j.getId()),
                j.isActive()
            ))
            .toList();

        List<ApplicationResponse> recentApps = applicationRepository.findByJobRecruiterIdOrderByCreatedAtDesc(recruiterId)
            .stream()
            .limit(6)
            .map(a -> applicationService.toResponse(a, true))
            .toList();

        return new RecruiterDashboardResponse(
            totalJobs,
            activeJobs,
            totalApplicants,
            shortlisted,
            interviewScheduled,
            selected,
            byStatus,
            perJob,
            recentApps
        );
    }

    private Map<String, Long> initStatusMap() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (ApplicationStatus s : ApplicationStatus.values()) {
            map.put(s.name(), 0L);
        }
        return map;
    }
}
