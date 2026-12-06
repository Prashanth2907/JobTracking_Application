package com.jobtrack.service;

import com.jobtrack.dto.JobRequest;
import com.jobtrack.dto.JobResponse;
import com.jobtrack.dto.PagedResponse;
import com.jobtrack.dto.PublicLandingResponse;
import com.jobtrack.entity.Job;
import com.jobtrack.entity.RecruiterProfile;
import com.jobtrack.entity.User;
import com.jobtrack.enums.EmploymentType;
import com.jobtrack.enums.ExperienceLevel;
import com.jobtrack.enums.Role;
import com.jobtrack.enums.WorkMode;
import com.jobtrack.exception.BadRequestException;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class JobService {

    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;

    public JobService(
        JobRepository jobRepository,
        UserRepository userRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        ApplicationRepository applicationRepository,
        SavedJobRepository savedJobRepository
    ) {
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<JobResponse> searchJobs(
        String keyword,
        String location,
        WorkMode workMode,
        EmploymentType employmentType,
        ExperienceLevel experienceLevel,
        String category,
        BigDecimal minSalary,
        BigDecimal maxSalary,
        String sortBy,
        int page,
        int size,
        Long currentUserId
    ) {
        Sort sort = switch (sortBy != null ? sortBy.toLowerCase() : "newest") {
            case "salary_desc" -> Sort.by(Sort.Direction.DESC, "salaryMax", "createdAt");
            case "salary_asc" -> Sort.by(Sort.Direction.ASC, "salaryMin").and(Sort.by(Sort.Direction.DESC, "createdAt"));
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50), sort);

        Specification<Job> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("companyName")), pattern),
                    cb.like(cb.lower(root.get("requiredSkills")), pattern),
                    cb.like(cb.lower(root.get("category")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            if (location != null && !location.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.trim().toLowerCase() + "%"));
            }
            if (workMode != null) {
                predicates.add(cb.equal(root.get("workMode"), workMode));
            }
            if (employmentType != null) {
                predicates.add(cb.equal(root.get("employmentType"), employmentType));
            }
            if (experienceLevel != null) {
                predicates.add(cb.equal(root.get("experienceLevel"), experienceLevel));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (minSalary != null) {
                predicates.add(cb.or(
                    cb.greaterThanOrEqualTo(root.get("salaryMax"), minSalary),
                    cb.greaterThanOrEqualTo(root.get("salaryMin"), minSalary)
                ));
            }
            if (maxSalary != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("salaryMin"), maxSalary));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Job> result = jobRepository.findAll(spec, pageable);
        List<JobResponse> content = result.getContent().stream()
            .map(job -> toResponse(job, currentUserId))
            .toList();

        return new PagedResponse<>(
            content,
            result.getNumber(),
            result.getSize(),
            result.getTotalElements(),
            result.getTotalPages(),
            result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public JobResponse getJobById(Long id, Long currentUserId) {
        Job job = jobRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));
        return toResponse(job, currentUserId);
    }

    @Transactional(readOnly = true)
    public List<JobResponse> getRecruiterJobs(Long recruiterId) {
        return jobRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiterId)
            .stream()
            .map(job -> toResponse(job, recruiterId))
            .toList();
    }

    @Transactional
    public JobResponse createJob(JobRequest request, Long recruiterId) {
        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter not found"));
        if (recruiter.getRole() != Role.RECRUITER) {
            throw new ForbiddenException("Only recruiters can create job listings");
        }
        validateSalaryRange(request.salaryMin(), request.salaryMax());

        RecruiterProfile profile = recruiterProfileRepository.findByUserId(recruiterId).orElse(null);
        String companyName = (request.companyName() != null && !request.companyName().isBlank())
            ? request.companyName().trim()
            : (profile != null && profile.getCompanyName() != null && !profile.getCompanyName().isBlank()
                ? profile.getCompanyName()
                : recruiter.getFullName() + " Inc.");

        Job job = new Job();
        job.setRecruiter(recruiter);
        job.setCompanyLogoUrl(profile != null ? profile.getCompanyLogoUrl() : null);
        applyRequest(job, request, companyName);
        job.setActive(request.active() == null || request.active());

        return toResponse(jobRepository.save(job), recruiterId);
    }

    @Transactional
    public JobResponse updateJob(Long jobId, JobRequest request, Long recruiterId) {
        Job job = findOwnedJob(jobId, recruiterId);
        validateSalaryRange(request.salaryMin(), request.salaryMax());
        String companyName = (request.companyName() != null && !request.companyName().isBlank())
            ? request.companyName().trim()
            : job.getCompanyName();
        applyRequest(job, request, companyName);
        if (request.active() != null) {
            job.setActive(request.active());
        }
        return toResponse(jobRepository.save(job), recruiterId);
    }

    @Transactional
    public JobResponse toggleJobStatus(Long jobId, boolean active, Long recruiterId) {
        Job job = findOwnedJob(jobId, recruiterId);
        job.setActive(active);
        return toResponse(jobRepository.save(job), recruiterId);
    }

    @Transactional
    public void deleteJob(Long jobId, Long recruiterId) {
        Job job = findOwnedJob(jobId, recruiterId);
        jobRepository.delete(job);
    }

    @Transactional(readOnly = true)
    public PublicLandingResponse getPublicLandingData(Long currentUserId) {
        long activeJobs = jobRepository.countByActiveTrue();
        long companies = jobRepository.countDistinctActiveCompanies();
        long applications = applicationRepository.count();
        long candidates = userRepository.findAll().stream()
            .filter(u -> u.getRole() == Role.CANDIDATE)
            .count();

        List<PublicLandingResponse.CategoryCount> categories = jobRepository.countActiveJobsByCategory()
            .stream()
            .limit(8)
            .map(row -> new PublicLandingResponse.CategoryCount((String) row[0], (Long) row[1]))
            .toList();

        List<Job> allActiveJobs = jobRepository.findAll(
            (root, query, cb) -> cb.isTrue(root.get("active")),
            Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Map<String, Long> openRolesByCompany = new LinkedHashMap<>();
        for (Job j : allActiveJobs) {
            openRolesByCompany.merge(j.getCompanyName(), 1L, Long::sum);
        }

        List<PublicLandingResponse.FeaturedCompany> featuredCompanies = recruiterProfileRepository
            .findTop8ByCompanyNameIsNotNullOrderByCreatedAtDesc()
            .stream()
            .map(rp -> new PublicLandingResponse.FeaturedCompany(
                rp.getCompanyName(),
                rp.getIndustry() != null ? rp.getIndustry() : "Technology",
                rp.getCompanyLocation() != null ? rp.getCompanyLocation() : "Remote",
                rp.getCompanyLogoUrl(),
                rp.getWebsite(),
                openRolesByCompany.getOrDefault(rp.getCompanyName(), 0L)
            ))
            .limit(6)
            .toList();

        List<JobResponse> latestJobs = jobRepository.findTop6ByActiveTrueOrderByCreatedAtDesc()
            .stream()
            .map(job -> toResponse(job, currentUserId))
            .toList();

        return new PublicLandingResponse(
            activeJobs,
            companies,
            applications,
            candidates,
            categories,
            featuredCompanies,
            latestJobs
        );
    }

    public Job findOwnedJob(Long jobId, Long recruiterId) {
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));
        if (!job.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to modify this job listing");
        }
        return job;
    }

    public JobResponse toResponse(Job job, Long currentUserId) {
        RecruiterProfile rp = recruiterProfileRepository.findByUserId(job.getRecruiter().getId()).orElse(null);
        List<String> skillsList = parseSkills(job.getRequiredSkills());
        long applicantsCount = applicationRepository.countByJobId(job.getId());
        boolean saved = currentUserId != null && savedJobRepository.existsByCandidateIdAndJobId(currentUserId, job.getId());
        boolean applied = currentUserId != null && applicationRepository.existsByJobIdAndCandidateId(job.getId(), currentUserId);

        return new JobResponse(
            job.getId(),
            job.getRecruiter().getId(),
            job.getRecruiter().getFullName(),
            job.getTitle(),
            job.getCompanyName(),
            job.getCompanyLogoUrl() != null ? job.getCompanyLogoUrl() : (rp != null ? rp.getCompanyLogoUrl() : null),
            rp != null ? rp.getIndustry() : null,
            rp != null ? rp.getWebsite() : null,
            job.getLocation(),
            job.getWorkMode(),
            job.getEmploymentType(),
            job.getExperienceLevel(),
            job.getCategory(),
            job.getSalaryMin(),
            job.getSalaryMax(),
            job.getSalaryCurrency(),
            skillsList,
            job.getDescription(),
            job.getResponsibilities(),
            job.getRequirements(),
            job.getApplicationDeadline(),
            job.isActive(),
            applicantsCount,
            saved,
            applied,
            job.getCreatedAt(),
            job.getUpdatedAt()
        );
    }

    private void applyRequest(Job job, JobRequest request, String companyName) {
        job.setTitle(request.title().trim());
        job.setCompanyName(companyName);
        job.setLocation(request.location().trim());
        job.setWorkMode(request.workMode());
        job.setEmploymentType(request.employmentType());
        job.setExperienceLevel(request.experienceLevel());
        job.setCategory(request.category().trim());
        job.setSalaryMin(request.salaryMin());
        job.setSalaryMax(request.salaryMax());
        job.setSalaryCurrency(
            request.salaryCurrency() != null && !request.salaryCurrency().isBlank()
                ? request.salaryCurrency().trim().toUpperCase()
                : "USD"
        );
        job.setRequiredSkills(joinSkills(request.requiredSkills()));
        job.setDescription(request.description().trim());
        job.setResponsibilities(request.responsibilities());
        job.setRequirements(request.requirements());
        job.setApplicationDeadline(request.applicationDeadline());
    }

    private void validateSalaryRange(BigDecimal min, BigDecimal max) {
        if (min != null && max != null && min.compareTo(max) > 0) {
            throw new BadRequestException("Minimum salary cannot exceed maximum salary");
        }
    }

    private String joinSkills(List<String> skills) {
        if (skills == null || skills.isEmpty()) {
            return "";
        }
        return skills.stream()
            .filter(Objects::nonNull)
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .reduce((a, b) -> a + ", " + b)
            .orElse("");
    }

    private List<String> parseSkills(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
    }
}
