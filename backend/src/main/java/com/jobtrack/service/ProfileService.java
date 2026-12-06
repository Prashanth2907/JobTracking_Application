package com.jobtrack.service;

import com.jobtrack.dto.*;
import com.jobtrack.entity.*;
import com.jobtrack.enums.Role;
import com.jobtrack.exception.BadRequestException;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.*;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final SkillRepository skillRepository;
    private final CandidateSkillRepository candidateSkillRepository;
    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final FileStorageService fileStorageService;

    public ProfileService(
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        SkillRepository skillRepository,
        CandidateSkillRepository candidateSkillRepository,
        ApplicationRepository applicationRepository,
        JobRepository jobRepository,
        FileStorageService fileStorageService
    ) {
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.skillRepository = skillRepository;
        this.candidateSkillRepository = candidateSkillRepository;
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public CandidateProfileResponse getCandidateProfile(Long userId) {
        User user = findUserWithRole(userId, Role.CANDIDATE);
        CandidateProfile profile = candidateProfileRepository.findByUserId(userId)
            .orElseGet(() -> candidateProfileRepository.save(new CandidateProfile(user)));
        return toCandidateResponse(profile);
    }

    @Transactional(readOnly = true)
    public CandidateProfileResponse getCandidateProfileForRecruiter(Long candidateUserId, Long recruiterId) {
        findUserWithRole(recruiterId, Role.RECRUITER);
        boolean hasAppliedToRecruiter = applicationRepository.findByJobRecruiterIdOrderByCreatedAtDesc(recruiterId)
            .stream()
            .anyMatch(app -> app.getCandidate().getId().equals(candidateUserId));
        if (!hasAppliedToRecruiter) {
            throw new ForbiddenException("You can only view profiles of candidates who applied to your jobs");
        }
        CandidateProfile profile = candidateProfileRepository.findByUserId(candidateUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
        return toCandidateResponse(profile);
    }

    @Transactional
    public CandidateProfileResponse updateCandidateProfile(Long userId, CandidateProfileUpdateRequest request) {
        User user = findUserWithRole(userId, Role.CANDIDATE);
        user.setFullName(request.fullName().trim());
        userRepository.save(user);

        CandidateProfile profile = candidateProfileRepository.findByUserId(userId)
            .orElseGet(() -> new CandidateProfile(user));

        profile.setPhone(trimOrNull(request.phone()));
        profile.setLocation(trimOrNull(request.location()));
        profile.setHeadline(trimOrNull(request.headline()));
        profile.setSummary(trimOrNull(request.summary()));
        profile.setPortfolioUrl(trimOrNull(request.portfolioUrl()));
        profile.setLinkedinUrl(trimOrNull(request.linkedinUrl()));
        profile.setGithubUrl(trimOrNull(request.githubUrl()));
        profile.setExperienceYears(request.experienceYears() != null ? request.experienceYears() : 0);

        if (request.skills() != null) {
            profile.getCandidateSkills().clear();
            candidateProfileRepository.saveAndFlush(profile);
            Set<String> seen = new HashSet<>();
            for (SkillDto skillDto : request.skills()) {
                if (skillDto.name() == null || skillDto.name().isBlank()) continue;
                String normalized = skillDto.name().trim();
                if (!seen.add(normalized.toLowerCase())) continue;
                Skill skill = skillRepository.findByNameIgnoreCase(normalized)
                    .orElseGet(() -> skillRepository.save(new Skill(normalized)));
                profile.getCandidateSkills().add(new CandidateSkill(profile, skill, skillDto.proficiency()));
            }
        }

        if (request.educations() != null) {
            profile.getEducations().clear();
            for (EducationDto eduDto : request.educations()) {
                Education edu = new Education();
                edu.setCandidateProfile(profile);
                edu.setInstitution(eduDto.institution().trim());
                edu.setDegree(eduDto.degree().trim());
                edu.setFieldOfStudy(trimOrNull(eduDto.fieldOfStudy()));
                edu.setStartDate(eduDto.startDate());
                edu.setEndDate(eduDto.endDate());
                edu.setGrade(trimOrNull(eduDto.grade()));
                edu.setDescription(trimOrNull(eduDto.description()));
                profile.getEducations().add(edu);
            }
        }

        if (request.experiences() != null) {
            profile.getExperiences().clear();
            for (ExperienceDto expDto : request.experiences()) {
                Experience exp = new Experience();
                exp.setCandidateProfile(profile);
                exp.setCompanyName(expDto.companyName().trim());
                exp.setJobTitle(expDto.jobTitle().trim());
                exp.setLocation(trimOrNull(expDto.location()));
                exp.setStartDate(expDto.startDate());
                exp.setEndDate(expDto.current() ? null : expDto.endDate());
                exp.setCurrent(expDto.current());
                exp.setDescription(trimOrNull(expDto.description()));
                profile.getExperiences().add(exp);
            }
        }

        return toCandidateResponse(candidateProfileRepository.save(profile));
    }

    @Transactional
    public CandidateProfileResponse uploadCandidateResume(Long userId, MultipartFile file) {
        User user = findUserWithRole(userId, Role.CANDIDATE);
        CandidateProfile profile = candidateProfileRepository.findByUserId(userId)
            .orElseGet(() -> candidateProfileRepository.save(new CandidateProfile(user)));
        String url = fileStorageService.storeResume(file);
        profile.setResumeUrl(url);
        profile.setResumeOriginalName(file.getOriginalFilename());
        return toCandidateResponse(candidateProfileRepository.save(profile));
    }

    @Transactional
    public CandidateProfileResponse uploadCandidatePhoto(Long userId, MultipartFile file) {
        User user = findUserWithRole(userId, Role.CANDIDATE);
        CandidateProfile profile = candidateProfileRepository.findByUserId(userId)
            .orElseGet(() -> candidateProfileRepository.save(new CandidateProfile(user)));
        String url = fileStorageService.storeImage(file, "photos");
        profile.setProfilePictureUrl(url);
        return toCandidateResponse(candidateProfileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public ResumeDownload downloadCandidateResume(Long userId) {
        CandidateProfile profile = candidateProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
        if (profile.getResumeUrl() == null || profile.getResumeUrl().isBlank()) {
            throw new ResourceNotFoundException("No resume uploaded yet");
        }
        Resource resource = fileStorageService.loadResumeResource(profile.getResumeUrl());
        String filename = profile.getResumeOriginalName() != null ? profile.getResumeOriginalName() : "resume.pdf";
        return new ResumeDownload(resource, filename);
    }

    @Transactional(readOnly = true)
    public RecruiterProfileResponse getRecruiterProfile(Long userId) {
        User user = findUserWithRole(userId, Role.RECRUITER);
        RecruiterProfile profile = recruiterProfileRepository.findByUserId(userId)
            .orElseGet(() -> recruiterProfileRepository.save(new RecruiterProfile(user)));
        return toRecruiterResponse(profile);
    }

    @Transactional
    public RecruiterProfileResponse updateRecruiterProfile(Long userId, RecruiterProfileUpdateRequest request) {
        User user = findUserWithRole(userId, Role.RECRUITER);
        user.setFullName(request.fullName().trim());
        userRepository.save(user);

        RecruiterProfile profile = recruiterProfileRepository.findByUserId(userId)
            .orElseGet(() -> new RecruiterProfile(user));
        profile.setCompanyName(request.companyName().trim());
        profile.setCompanyDescription(trimOrNull(request.companyDescription()));
        profile.setWebsite(trimOrNull(request.website()));
        profile.setIndustry(trimOrNull(request.industry()));
        profile.setCompanyLocation(trimOrNull(request.companyLocation()));
        profile.setCompanySize(trimOrNull(request.companySize()));
        profile = recruiterProfileRepository.save(profile);

        // Sync company name across active recruiter jobs
        List<Job> jobs = jobRepository.findByRecruiterIdOrderByCreatedAtDesc(userId);
        for (Job job : jobs) {
            job.setCompanyName(profile.getCompanyName());
        }
        jobRepository.saveAll(jobs);

        return toRecruiterResponse(profile);
    }

    @Transactional
    public RecruiterProfileResponse uploadCompanyLogo(Long userId, MultipartFile file) {
        User user = findUserWithRole(userId, Role.RECRUITER);
        RecruiterProfile profile = recruiterProfileRepository.findByUserId(userId)
            .orElseGet(() -> recruiterProfileRepository.save(new RecruiterProfile(user)));
        String url = fileStorageService.storeImage(file, "logos");
        profile.setCompanyLogoUrl(url);
        profile = recruiterProfileRepository.save(profile);

        List<Job> jobs = jobRepository.findByRecruiterIdOrderByCreatedAtDesc(userId);
        for (Job job : jobs) {
            job.setCompanyLogoUrl(url);
        }
        jobRepository.saveAll(jobs);

        return toRecruiterResponse(profile);
    }

    public int calculateCompletionPercentage(CandidateProfile profile) {
        int score = 15; // account name & email
        if (hasText(profile.getPhone())) score += 5;
        if (hasText(profile.getLocation())) score += 10;
        if (hasText(profile.getHeadline())) score += 10;
        if (hasText(profile.getSummary())) score += 10;
        if (hasText(profile.getProfilePictureUrl())) score += 10;
        if (hasText(profile.getResumeUrl())) score += 15;
        if (hasText(profile.getLinkedinUrl()) || hasText(profile.getPortfolioUrl()) || hasText(profile.getGithubUrl())) score += 5;
        if (profile.getCandidateSkills() != null && !profile.getCandidateSkills().isEmpty()) score += 10;
        if (profile.getEducations() != null && !profile.getEducations().isEmpty()) score += 5;
        if (profile.getExperiences() != null && !profile.getExperiences().isEmpty()) score += 5;
        return Math.min(score, 100);
    }

    private CandidateProfileResponse toCandidateResponse(CandidateProfile p) {
        List<SkillDto> skills = p.getCandidateSkills().stream()
            .map(cs -> new SkillDto(cs.getSkill().getName(), cs.getProficiency()))
            .toList();
        List<EducationDto> educations = p.getEducations().stream()
            .map(e -> new EducationDto(
                e.getId(), e.getInstitution(), e.getDegree(), e.getFieldOfStudy(),
                e.getStartDate(), e.getEndDate(), e.getGrade(), e.getDescription()
            ))
            .toList();
        List<ExperienceDto> experiences = p.getExperiences().stream()
            .map(ex -> new ExperienceDto(
                ex.getId(), ex.getCompanyName(), ex.getJobTitle(), ex.getLocation(),
                ex.getStartDate(), ex.getEndDate(), ex.isCurrent(), ex.getDescription()
            ))
            .toList();

        return new CandidateProfileResponse(
            p.getId(),
            p.getUser().getId(),
            p.getUser().getFullName(),
            p.getUser().getEmail(),
            p.getPhone(),
            p.getLocation(),
            p.getHeadline(),
            p.getSummary(),
            p.getProfilePictureUrl(),
            p.getResumeUrl(),
            p.getResumeOriginalName(),
            p.getPortfolioUrl(),
            p.getLinkedinUrl(),
            p.getGithubUrl(),
            p.getExperienceYears(),
            calculateCompletionPercentage(p),
            skills,
            educations,
            experiences
        );
    }

    private RecruiterProfileResponse toRecruiterResponse(RecruiterProfile rp) {
        return new RecruiterProfileResponse(
            rp.getId(),
            rp.getUser().getId(),
            rp.getUser().getFullName(),
            rp.getUser().getEmail(),
            rp.getCompanyName(),
            rp.getCompanyDescription(),
            rp.getWebsite(),
            rp.getCompanyLogoUrl(),
            rp.getIndustry(),
            rp.getCompanyLocation(),
            rp.getCompanySize()
        );
    }

    private User findUserWithRole(Long userId, Role expectedRole) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        if (user.getRole() != expectedRole) {
            throw new BadRequestException("This profile endpoint is only available for " + expectedRole.name().toLowerCase() + " accounts");
        }
        return user;
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private String trimOrNull(String s) {
        return (s != null && !s.isBlank()) ? s.trim() : null;
    }

    public record ResumeDownload(Resource resource, String filename) {}
}
