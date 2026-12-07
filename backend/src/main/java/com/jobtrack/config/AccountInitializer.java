package com.jobtrack.config;

import com.jobtrack.entity.*;
import com.jobtrack.enums.*;
import com.jobtrack.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.List;

@Component
@Order(1)
public class AccountInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AccountInitializer.class);

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final SkillRepository skillRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    private final String adminEmail;
    private final String adminPassword;

    private final boolean demoEnabled;
    private final String demoCandidateEmail;
    private final String demoCandidatePassword;
    private final String demoRecruiterEmail;
    private final String demoRecruiterPassword;
    private final String demoAdminEmail;
    private final String demoAdminPassword;
    private final String uploadDir;

    public AccountInitializer(
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        SkillRepository skillRepository,
        JobRepository jobRepository,
        ApplicationRepository applicationRepository,
        NotificationRepository notificationRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.admin.email:}") String adminEmail,
        @Value("${app.admin.password:}") String adminPassword,
        @Value("${app.demo.enabled:true}") boolean demoEnabled,
        @Value("${app.demo.candidate-email:}") String demoCandidateEmail,
        @Value("${app.demo.candidate-password:}") String demoCandidatePassword,
        @Value("${app.demo.recruiter-email:}") String demoRecruiterEmail,
        @Value("${app.demo.recruiter-password:}") String demoRecruiterPassword,
        @Value("${app.demo.admin-email:}") String demoAdminEmail,
        @Value("${app.demo.admin-password:}") String demoAdminPassword,
        @Value("${app.upload.dir:uploads}") String uploadDir
    ) {
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.skillRepository = skillRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.demoEnabled = demoEnabled;
        this.demoCandidateEmail = demoCandidateEmail;
        this.demoCandidatePassword = demoCandidatePassword;
        this.demoRecruiterEmail = demoRecruiterEmail;
        this.demoRecruiterPassword = demoRecruiterPassword;
        this.demoAdminEmail = demoAdminEmail;
        this.demoAdminPassword = demoAdminPassword;
        this.uploadDir = uploadDir;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        initializeRealAdmin();
        if (demoEnabled) {
            initializeDemoAccounts();
        }
    }

    private void initializeRealAdmin() {
        if (!hasText(adminEmail) || !hasText(adminPassword)) {
            log.info("ADMIN_EMAIL or ADMIN_PASSWORD not configured; skipping primary admin initialization.");
            return;
        }
        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByRoleAndDemoAccountFalse(Role.ADMIN) || userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            log.info("Primary administrator account already exists; skipping initialization.");
            return;
        }
        User admin = new User(
            "Platform Administrator",
            normalizedEmail,
            passwordEncoder.encode(adminPassword),
            Role.ADMIN
        );
        admin.setDemoAccount(false);
        admin.setEnabled(true);
        admin.setBlocked(false);
        userRepository.save(admin);
        log.info("Initialized primary administrator account for {}", normalizedEmail);
    }

    private void initializeDemoAccounts() throws Exception {
        String sampleResumeUrl = ensureDemoResume();

        User demoAdmin = ensureDemoUser(
            "Demo Administrator",
            demoAdminEmail,
            demoAdminPassword,
            Role.ADMIN
        );

        User demoRecruiter = ensureDemoUser(
            "Jordan Blake (Demo)",
            demoRecruiterEmail,
            demoRecruiterPassword,
            Role.RECRUITER
        );
        if (demoRecruiter != null) {
            ensureDemoRecruiterProfileAndJobs(demoRecruiter);
        }

        User demoCandidate = ensureDemoUser(
            "Riley Morgan (Demo)",
            demoCandidateEmail,
            demoCandidatePassword,
            Role.CANDIDATE
        );
        if (demoCandidate != null) {
            ensureDemoCandidateProfileAndApps(demoCandidate, demoRecruiter, sampleResumeUrl);
        }

        if (demoAdmin != null && notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(demoAdmin.getId()).isEmpty()) {
            notificationRepository.save(new Notification(
                demoAdmin,
                "Demo Admin Console Ready",
                "Explore user management, job moderation, and platform analytics in safe Demo Mode.",
                NotificationType.SYSTEM,
                null
            ));
        }
    }

    private User ensureDemoUser(String fullName, String email, String rawPassword, Role role) {
        if (!hasText(email) || !hasText(rawPassword)) {
            return null;
        }
        String normalized = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalized)
            .orElseGet(() -> {
                User user = new User(fullName, normalized, passwordEncoder.encode(rawPassword), role);
                user.setDemoAccount(true);
                user.setEnabled(true);
                user.setBlocked(false);
                return userRepository.save(user);
            });
    }

    private void ensureDemoRecruiterProfileAndJobs(User recruiter) {
        if (recruiterProfileRepository.findByUserId(recruiter.getId()).isEmpty()) {
            RecruiterProfile rp = new RecruiterProfile(recruiter);
            rp.setCompanyName("Horizon Cloud Demo");
            rp.setCompanyDescription("Demo employer workspace showcasing end-to-end hiring, applicant review, and interview scheduling.");
            rp.setWebsite("https://horizon-demo.example.com");
            rp.setIndustry("Cloud & Developer Tools");
            rp.setCompanyLocation("San Francisco, CA");
            rp.setCompanySize("250-500 employees");
            recruiterProfileRepository.save(rp);
        }

        if (jobRepository.countByRecruiterId(recruiter.getId()) == 0) {
            Job j1 = buildDemoJob(recruiter, "Full-Stack Software Engineer (Demo)", "Horizon Cloud Demo", "Remote",
                WorkMode.REMOTE, EmploymentType.FULL_TIME, ExperienceLevel.MID, "Software Engineering",
                125000, 155000, "Java, Spring Boot, React, MySQL, Tailwind CSS",
                "Build end-to-end features across our customer portal and Spring Boot APIs.",
                JobApprovalStatus.APPROVED, true);

            Job j2 = buildDemoJob(recruiter, "Senior Backend Architect (Demo)", "Horizon Cloud Demo", "San Francisco, CA",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Backend & Cloud",
                160000, 195000, "Java 17, Spring Security, TiDB, Docker, Microservices",
                "Architect distributed APIs and mentor engineering squads.",
                JobApprovalStatus.APPROVED, true);

            Job pending1 = buildDemoJob(recruiter, "AI Solutions Engineer (Pending Review)", "Horizon Cloud Demo", "New York, NY",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Data & AI",
                150000, 185000, "Python, LLMs, Spring Boot, Vector Search",
                "Demo listing awaiting administrator moderation approval.",
                JobApprovalStatus.PENDING, false);

            Job pending2 = buildDemoJob(recruiter, "Frontend Product Engineer (Pending Review)", "Horizon Cloud Demo", "Austin, TX",
                WorkMode.REMOTE, EmploymentType.CONTRACT, ExperienceLevel.MID, "Frontend & UI",
                110000, 135000, "React, JavaScript, Tailwind CSS, Recharts",
                "Second demo listing in the admin moderation queue.",
                JobApprovalStatus.PENDING, false);

            jobRepository.saveAll(List.of(j1, j2, pending1, pending2));
        }
    }

    private void ensureDemoCandidateProfileAndApps(User candidate, User demoRecruiter, String resumeUrl) {
        if (candidateProfileRepository.findByUserId(candidate.getId()).isEmpty()) {
            CandidateProfile cp = new CandidateProfile(candidate);
            cp.setPhone("+1 (415) 555-0142");
            cp.setLocation("San Francisco, CA");
            cp.setHeadline("Full-Stack Developer | Java, Spring Boot & React");
            cp.setSummary("Demo candidate profile showcasing resume management, skill tagging, and real-time application tracking.");
            cp.setPortfolioUrl("https://riley-demo.dev");
            cp.setLinkedinUrl("https://linkedin.com/in/riley-demo");
            cp.setExperienceYears(4);
            cp.setResumeUrl(resumeUrl);
            cp.setResumeOriginalName("Riley_Morgan_Demo_Resume.pdf");

            for (String s : List.of("Java", "Spring Boot", "React", "MySQL", "Tailwind CSS")) {
                Skill skill = skillRepository.findByNameIgnoreCase(s)
                    .orElseGet(() -> skillRepository.save(new Skill(s)));
                cp.getCandidateSkills().add(new CandidateSkill(cp, skill, "Advanced"));
            }

            Education edu = new Education();
            edu.setCandidateProfile(cp);
            edu.setInstitution("State University of Technology");
            edu.setDegree("B.S.");
            edu.setFieldOfStudy("Computer Science");
            edu.setStartDate(LocalDate.of(2017, 9, 1));
            edu.setEndDate(LocalDate.of(2021, 5, 20));
            edu.setGrade("3.8 GPA");
            cp.getEducations().add(edu);

            Experience exp = new Experience();
            exp.setCandidateProfile(cp);
            exp.setCompanyName("CloudBridge Apps");
            exp.setJobTitle("Software Engineer");
            exp.setLocation("Remote");
            exp.setStartDate(LocalDate.of(2022, 1, 10));
            exp.setCurrent(true);
            exp.setDescription("Built REST APIs in Spring Boot and React dashboards.");
            cp.getExperiences().add(exp);

            candidateProfileRepository.save(cp);
        }

        if (demoRecruiter != null && applicationRepository.countByCandidateId(candidate.getId()) == 0) {
            List<Job> demoJobs = jobRepository.findByRecruiterIdOrderByCreatedAtDesc(demoRecruiter.getId())
                .stream()
                .filter(j -> j.getApprovalStatus() == JobApprovalStatus.APPROVED)
                .toList();
            if (!demoJobs.isEmpty()) {
                Application a1 = new Application();
                a1.setJob(demoJobs.get(0));
                a1.setCandidate(candidate);
                a1.setResumeUrl(resumeUrl);
                a1.setResumeOriginalName("Riley_Morgan_Demo_Resume.pdf");
                a1.setCoverLetter("Excited to explore full-stack engineering opportunities at Horizon Cloud Demo.");
                a1.setStatus(ApplicationStatus.SHORTLISTED);
                a1.setRecruiterNotes("Strong match on Spring Boot and React.");
                applicationRepository.save(a1);

                if (demoJobs.size() > 1) {
                    Application a2 = new Application();
                    a2.setJob(demoJobs.get(1));
                    a2.setCandidate(candidate);
                    a2.setResumeUrl(resumeUrl);
                    a2.setResumeOriginalName("Riley_Morgan_Demo_Resume.pdf");
                    a2.setCoverLetter("Applying with 4 years of backend Java and SQL performance tuning experience.");
                    a2.setStatus(ApplicationStatus.UNDER_REVIEW);
                    applicationRepository.save(a2);
                }
            }
        }
    }

    private Job buildDemoJob(
        User recruiter, String title, String company, String location,
        WorkMode workMode, EmploymentType empType, ExperienceLevel expLevel, String category,
        int salMin, int salMax, String skills, String desc,
        JobApprovalStatus approvalStatus, boolean active
    ) {
        Job job = new Job();
        job.setRecruiter(recruiter);
        job.setTitle(title);
        job.setCompanyName(company);
        job.setLocation(location);
        job.setWorkMode(workMode);
        job.setEmploymentType(empType);
        job.setExperienceLevel(expLevel);
        job.setCategory(category);
        job.setSalaryMin(BigDecimal.valueOf(salMin));
        job.setSalaryMax(BigDecimal.valueOf(salMax));
        job.setSalaryCurrency("USD");
        job.setRequiredSkills(skills);
        job.setDescription(desc);
        job.setResponsibilities("Collaborate with product and engineering teams\nDeliver tested features");
        job.setRequirements("Strong problem-solving skills\nProduction experience with listed stack");
        job.setApplicationDeadline(LocalDate.now().plusDays(30));
        job.setApprovalStatus(approvalStatus);
        job.setActive(active);
        return job;
    }

    private String ensureDemoResume() throws Exception {
        Path resumeDir = Paths.get(uploadDir).toAbsolutePath().normalize().resolve("resumes");
        Files.createDirectories(resumeDir);
        Path target = resumeDir.resolve("sample-demo-resume.pdf");
        if (!Files.exists(target)) {
            String minimalPdf = "%PDF-1.4\n1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n"
                + "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n"
                + "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj\n"
                + "4 0 obj<< /Length 68 >>stream\nBT /F1 18 Tf 72 720 Td (JobTrack Sample Candidate Resume) Tj ET\nendstream\nendobj\n"
                + "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n"
                + "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000359 00000 n \n"
                + "trailer<< /Size 6 /Root 1 0 R >>\nstartxref\n429\n%%EOF\n";
            Files.write(target, minimalPdf.getBytes(StandardCharsets.UTF_8));
        }
        return "/uploads/resumes/sample-demo-resume.pdf";
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
