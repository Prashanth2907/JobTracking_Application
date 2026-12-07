package com.jobtrack.config;

import com.jobtrack.entity.*;
import com.jobtrack.enums.*;
import com.jobtrack.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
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
import java.time.LocalDateTime;
import java.util.List;

@Component
@Order(2)
@Profile("!prod")
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final SkillRepository skillRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final InterviewRepository interviewRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    private final String candidatePassword;
    private final String recruiterPassword;
    private final String uploadDir;

    public DataSeeder(
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        SkillRepository skillRepository,
        JobRepository jobRepository,
        ApplicationRepository applicationRepository,
        SavedJobRepository savedJobRepository,
        InterviewRepository interviewRepository,
        NotificationRepository notificationRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.candidate-password:}") String candidatePassword,
        @Value("${app.seed.recruiter-password:}") String recruiterPassword,
        @Value("${app.upload.dir:uploads}") String uploadDir
    ) {
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.skillRepository = skillRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
        this.interviewRepository = interviewRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.candidatePassword = candidatePassword;
        this.recruiterPassword = recruiterPassword;
        this.uploadDir = uploadDir;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (userRepository.existsByEmailIgnoreCase("recruiter@jobtrack.dev")) {
            return;
        }
        if (candidatePassword == null || candidatePassword.isBlank() || recruiterPassword == null || recruiterPassword.isBlank()) {
            return;
        }

        String sampleResumeUrl = ensureSamplePdf();

        // 1. Recruiters & Companies
        User r1 = createUser("Elena Rostova", "recruiter@jobtrack.dev", recruiterPassword, Role.RECRUITER);
        createRecruiterProfile(r1, "Aether Cloud Systems",
            "Building ultra-low-latency cloud infrastructure and developer platforms used by engineering teams globally.",
            "https://aethercloud.example.com", "Cloud & Infrastructure", "San Francisco, CA", "500-1000 employees");

        User r2 = createUser("Marcus Vance", "talent@finpulse.dev", recruiterPassword, Role.RECRUITER);
        createRecruiterProfile(r2, "FinPulse Labs",
            "Modernizing real-time treasury, payments, and risk analytics for high-growth fintech leaders.",
            "https://finpulse.example.com", "FinTech & Payments", "New York, NY", "200-500 employees");

        User r3 = createUser("Sophia Lin", "hiring@novadata.dev", recruiterPassword, Role.RECRUITER);
        createRecruiterProfile(r3, "NovaData AI",
            "Enterprise applied AI platform turning unstructured operational data into reliable decisions.",
            "https://novadata.example.com", "Artificial Intelligence", "Austin, TX", "100-250 employees");

        User r4 = createUser("David Okafor", "careers@vervehealth.dev", recruiterPassword, Role.RECRUITER);
        createRecruiterProfile(r4, "VerveHealth Tech",
            "Digital care coordination and HIPAA-compliant telehealth software improving patient outcomes.",
            "https://vervehealth.example.com", "HealthTech", "Seattle, WA", "250-500 employees");

        // 2. Candidates
        User c1 = createUser("Aarav Sharma", "candidate@jobtrack.dev", candidatePassword, Role.CANDIDATE);
        CandidateProfile cp1 = new CandidateProfile(c1);
        cp1.setPhone("+1 (415) 890-3321");
        cp1.setLocation("San Francisco, CA");
        cp1.setHeadline("Senior Full-Stack Engineer | Java, Spring Boot & React");
        cp1.setSummary("Product-minded full-stack engineer with 5+ years designing resilient Spring Boot microservices, MySQL schemas, and accessible React applications.");
        cp1.setPortfolioUrl("https://aaravsharma.dev");
        cp1.setLinkedinUrl("https://linkedin.com/in/aarav-sharma-dev");
        cp1.setGithubUrl("https://github.com/aaravsharma");
        cp1.setExperienceYears(5);
        cp1.setResumeUrl(sampleResumeUrl);
        cp1.setResumeOriginalName("Aarav_Sharma_Resume.pdf");
        addSkills(cp1, List.of("Java", "Spring Boot", "React", "MySQL", "Docker", "Tailwind CSS"));
        addEducation(cp1, "University of California, Berkeley", "Bachelor of Science", "Computer Science",
            LocalDate.of(2016, 8, 20), LocalDate.of(2020, 5, 18), "3.85 GPA");
        addExperience(cp1, "Skyline Software", "Software Engineer II", "San Francisco, CA",
            LocalDate.of(2022, 3, 1), null, true,
            "Led migration of core billing APIs to Spring Boot 3 and reduced p95 latency by 38%.");
        addExperience(cp1, "PixelForge Labs", "Junior Full-Stack Developer", "San Jose, CA",
            LocalDate.of(2020, 6, 15), LocalDate.of(2022, 2, 15), false,
            "Built customer analytics dashboards in React and RESTful backend endpoints.");
        candidateProfileRepository.save(cp1);

        User c2 = createUser("Maya Chen", "maya.chen@jobtrack.dev", candidatePassword, Role.CANDIDATE);
        CandidateProfile cp2 = new CandidateProfile(c2);
        cp2.setPhone("+1 (212) 555-0194");
        cp2.setLocation("New York, NY");
        cp2.setHeadline("Frontend Engineer & Design Systems Specialist");
        cp2.setSummary("Frontend engineer focused on React performance, design systems, and delightful data visualization.");
        cp2.setLinkedinUrl("https://linkedin.com/in/mayachen-ui");
        cp2.setExperienceYears(3);
        cp2.setResumeUrl(sampleResumeUrl);
        cp2.setResumeOriginalName("Maya_Chen_Resume.pdf");
        addSkills(cp2, List.of("React", "JavaScript", "Tailwind CSS", "Figma", "REST APIs"));
        addEducation(cp2, "New York University", "Master of Science", "Interactive Media & Computing",
            LocalDate.of(2019, 9, 1), LocalDate.of(2021, 5, 20), "3.9 GPA");
        candidateProfileRepository.save(cp2);

        // 3. 16 Realistic Jobs
        List<Job> jobs = List.of(
            buildJob(r1, "Senior Full-Stack Java & React Engineer", "Aether Cloud Systems", "San Francisco, CA",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Software Engineering",
                145000, 185000, "Java, Spring Boot, React, MySQL, AWS, Docker",
                "Join Aether's core developer experience team to build high-throughput cloud control plane APIs and sleek customer dashboards.",
                "Design and ship scalable Spring Boot 3 REST services\nArchitect responsive React + Tailwind CSS workflows\nCollaborate with product designers and SREs on reliability",
                "4+ years with Java and Spring Boot\nStrong proficiency in React, state management, and SQL optimization\nExperience with JWT security and CI/CD pipelines", 25),

            buildJob(r1, "Staff Platform & DevOps Engineer", "Aether Cloud Systems", "Remote",
                WorkMode.REMOTE, EmploymentType.FULL_TIME, ExperienceLevel.LEAD, "DevOps & SRE",
                170000, 215000, "Kubernetes, Terraform, AWS, Go, Linux, Prometheus",
                "Lead multi-region infrastructure automation and observability across Aether's global edge clusters.",
                "Own Kubernetes cluster lifecycle and zero-downtime deployments\nDrive SLO governance and incident response tooling\nMentor platform engineers across regions",
                "6+ years in SRE or cloud infrastructure\nDeep expertise in Terraform, Kubernetes, and observability stacks", 30),

            buildJob(r1, "Cloud Security Analyst", "Aether Cloud Systems", "London, UK",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.MID, "Cybersecurity",
                95000, 125000, "IAM, OAuth2, Cloud Security, SIEM, Python",
                "Protect customer workloads and automate continuous compliance checks across multi-cloud accounts.",
                "Conduct threat modeling for new platform capabilities\nAutomate vulnerability triage and IAM auditing",
                "3+ years in application or cloud security\nFamiliarity with OWASP Top 10 and SOC2 controls", 20),

            buildJob(r1, "Software Engineering Intern (Backend)", "Aether Cloud Systems", "San Francisco, CA",
                WorkMode.ONSITE, EmploymentType.INTERNSHIP, ExperienceLevel.ENTRY, "Software Engineering",
                48000, 62000, "Java, Spring Boot, SQL, Git, REST APIs",
                "12-week paid engineering internship working directly with senior mentors on production microservices.",
                "Implement REST API endpoints and unit tests\nParticipate in architecture reviews and sprint demos",
                "Pursuing BS/MS in Computer Science or equivalent\nSolid foundation in Java, data structures, and relational databases", 18),

            buildJob(r2, "Frontend Architect (React & Design Systems)", "FinPulse Labs", "New York, NY",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Frontend & UI",
                150000, 190000, "React, JavaScript, Tailwind CSS, Recharts, Accessibility",
                "Shape the visual architecture and component library powering real-time institutional treasury workflows.",
                "Own the FinPulse design system and accessibility standards\nOptimize real-time charts and complex data tables",
                "5+ years building production React SPAs\nStrong eye for typography, micro-interactions, and web performance", 22),

            buildJob(r2, "Backend Microservices Engineer", "FinPulse Labs", "New York, NY",
                WorkMode.ONSITE, EmploymentType.FULL_TIME, ExperienceLevel.MID, "Backend & Cloud",
                125000, 155000, "Java, Spring Boot, MySQL, Kafka, Redis",
                "Build ultra-reliable ledger and settlement services handling millions of daily financial events.",
                "Develop idempotent payment processing services\nTune MySQL indexing and transactional isolation levels",
                "3+ years with Java, Spring Data JPA, and relational databases\nUnderstanding of distributed consistency patterns", 28),

            buildJob(r2, "Senior Product Designer (SaaS)", "FinPulse Labs", "Remote",
                WorkMode.REMOTE, EmploymentType.CONTRACT, ExperienceLevel.SENIOR, "Product & Design",
                110000, 140000, "Figma, Design Systems, User Research, Prototyping",
                "Partner with product managers to simplify complex B2B cash-flow forecasting experiences.",
                "Deliver end-to-end UX flows, wireframes, and interactive prototypes\nRun usability sessions with enterprise CFO teams",
                "4+ years designing B2B SaaS or fintech applications\nPortfolio demonstrating strong systems thinking", 15),

            buildJob(r2, "VP of Engineering", "FinPulse Labs", "New York, NY",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.EXECUTIVE, "Software Engineering",
                230000, 280000, "Engineering Leadership, Architecture, FinTech, Scaling Teams",
                "Lead a 60-person engineering organization scaling FinPulse's next generation of global payment products.",
                "Scale engineering hiring, delivery cadence, and technical excellence\nPartner with CEO and CPO on multi-year product roadmap",
                "10+ years in software engineering with 5+ years leading multi-team orgs", 35),

            buildJob(r3, "Applied Machine Learning Engineer", "NovaData AI", "Austin, TX",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Data & AI",
                155000, 200000, "Python, PyTorch, RAG, Vector Search, FastAPI",
                "Design retrieval-augmented generation pipelines and evaluation harnesses for enterprise knowledge assistants.",
                "Improve retrieval accuracy, chunking strategies, and latency\nDeploy fine-tuned embedding models into production",
                "4+ years in ML/NLP engineering\nHands-on experience with LLMs, vector databases, and eval metrics", 21),

            buildJob(r3, "Data Platform Engineer", "NovaData AI", "Remote",
                WorkMode.REMOTE, EmploymentType.FULL_TIME, ExperienceLevel.MID, "Data & AI",
                120000, 150000, "SQL, Apache Spark, Kafka, Python, Airflow",
                "Build high-throughput ingestion pipelines feeding NovaData's real-time analytics warehouse.",
                "Architect streaming and batch ETL jobs\nEnsure schema governance and data quality monitoring",
                "3+ years building scalable data pipelines in Python/SQL", 19),

            buildJob(r3, "Technical Writer & Developer Advocate", "NovaData AI", "Remote",
                WorkMode.REMOTE, EmploymentType.PART_TIME, ExperienceLevel.MID, "Product & Design",
                65000, 85000, "API Documentation, OpenAPI, Python, Developer Experience",
                "Craft crystal-clear API guides, quickstarts, and sample apps for developers integrating NovaData.",
                "Author SDK tutorials and interactive code examples\nGather feedback from community developers",
                "2+ years writing developer documentation for REST APIs or SDKs", 24),

            buildJob(r3, "Junior Full-Stack Developer", "NovaData AI", "Austin, TX",
                WorkMode.ONSITE, EmploymentType.FULL_TIME, ExperienceLevel.ENTRY, "Software Engineering",
                82000, 102000, "Java, Spring Boot, React, MySQL, Git",
                "Accelerate your career building customer-facing workflow builders and backend APIs alongside senior engineers.",
                "Ship full-stack features across React and Spring Boot\nWrite automated integration tests and participate in code reviews",
                "1+ year of project or internship experience in Java and React", 30),

            buildJob(r4, "Senior React Native Mobile Engineer", "VerveHealth Tech", "Seattle, WA",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.SENIOR, "Mobile Development",
                140000, 175000, "React Native, JavaScript, iOS, Android, REST APIs",
                "Build intuitive patient care companion apps connecting clinicians and patients seamlessly.",
                "Deliver offline-capable mobile experiences with smooth animations\nCollaborate with backend teams on secure HIPAA-ready APIs",
                "4+ years with React Native and mobile release pipelines", 26),

            buildJob(r4, "Java Spring Boot API Developer", "VerveHealth Tech", "Bengaluru, India",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.MID, "Backend & Cloud",
                45000, 68000, "Java 17, Spring Boot, Spring Security, MySQL, JWT",
                "Develop secure healthcare scheduling and electronic health record integration APIs.",
                "Build and maintain Spring Boot microservices\nImplement strict RBAC and audit logging",
                "2-5 years with Java 17, Spring Boot 3, and MySQL", 27),

            buildJob(r4, "QA Automation Engineer", "VerveHealth Tech", "Remote",
                WorkMode.REMOTE, EmploymentType.FREELANCE, ExperienceLevel.MID, "Software Engineering",
                75000, 98000, "Playwright, JUnit, Postman, CI/CD, API Testing",
                "Expand end-to-end automated regression suites across web portals and REST APIs.",
                "Design resilient E2E UI and API test harnesses\nPartner with engineering teams to prevent regressions",
                "3+ years in automated web and REST API testing", 17),

            buildJob(r4, "Lead Solutions Architect", "VerveHealth Tech", "Boston, MA",
                WorkMode.ONSITE, EmploymentType.FULL_TIME, ExperienceLevel.LEAD, "Backend & Cloud",
                165000, 205000, "Enterprise Architecture, Java, Microservices, HL7/FHIR, AWS",
                "Guide hospital network integrations and define reference architectures for enterprise deployments.",
                "Lead technical discovery with enterprise healthcare clients\nAuthor system integration blueprints",
                "7+ years architecting distributed enterprise systems", 32)
        );

        List<Job> savedJobsList = jobRepository.saveAll(jobs);

        // 4. Sample Applications across statuses
        Application app1 = createApplication(savedJobsList.get(0), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "Excited to bring my 5 years of Java 17, Spring Boot, and React experience to Aether Cloud Systems.",
            ApplicationStatus.INTERVIEW_SCHEDULED, "Strong backend fundamentals and relevant React portfolio.");

        Application app2 = createApplication(savedJobsList.get(4), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "I have built multiple Recharts and Tailwind CSS design systems and would love to contribute to FinPulse.",
            ApplicationStatus.SHORTLISTED, "Great full-stack overlap; ready for technical round.");

        Application app3 = createApplication(savedJobsList.get(5), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "Passionate about high-consistency MySQL and Spring Boot ledger systems.",
            ApplicationStatus.UNDER_REVIEW, "Reviewing past payment-system experience.");

        createApplication(savedJobsList.get(8), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "Interested in transitioning my backend engineering skills into applied AI systems.",
            ApplicationStatus.APPLIED, null);

        createApplication(savedJobsList.get(1), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "Applying for the Staff Platform role based on my Docker and AWS work.",
            ApplicationStatus.REJECTED, "Looking for deeper Kubernetes operator experience.");

        createApplication(savedJobsList.get(13), c1, sampleResumeUrl, "Aarav_Sharma_Resume.pdf",
            "Experienced with Spring Security, JWT, and MySQL schema design.",
            ApplicationStatus.SELECTED, "Unanimous hire from technical panel!");

        createApplication(savedJobsList.get(4), c2, sampleResumeUrl, "Maya_Chen_Resume.pdf",
            "Design systems and accessible React interfaces are my core specialty.",
            ApplicationStatus.SHORTLISTED, "Outstanding Figma and React portfolio.");

        createApplication(savedJobsList.get(6), c2, sampleResumeUrl, "Maya_Chen_Resume.pdf",
            "Would love to support FinPulse's SaaS UX redesign.",
            ApplicationStatus.APPLIED, null);

        // 5. Sample Interview for app1
        Interview interview = new Interview();
        interview.setApplication(app1);
        interview.setScheduledBy(r1);
        interview.setScheduledAt(LocalDateTime.now().plusDays(3).withHour(11).withMinute(0).withSecond(0).withNano(0));
        interview.setDurationMinutes(45);
        interview.setInterviewType(InterviewType.TECHNICAL);
        interview.setMeetingLink("https://meet.jobtrack.dev/aether-tech-round");
        interview.setNotes("System design + live Spring Boot & React architecture walkthrough.");
        interview.setStatus(InterviewStatus.SCHEDULED);
        interviewRepository.save(interview);

        // 6. Saved Jobs for c1
        savedJobRepository.save(new SavedJob(c1, savedJobsList.get(8)));
        savedJobRepository.save(new SavedJob(c1, savedJobsList.get(12)));
        savedJobRepository.save(new SavedJob(c2, savedJobsList.get(0)));

        // 7. Notifications
        notificationRepository.save(new Notification(c1, "Interview Scheduled",
            "Your technical interview for Senior Full-Stack Java & React Engineer at Aether Cloud Systems is scheduled.",
            NotificationType.INTERVIEW_SCHEDULED, app1.getId()));
        notificationRepository.save(new Notification(c1, "Application Shortlisted",
            "FinPulse Labs shortlisted your application for Frontend Architect (React & Design Systems).",
            NotificationType.APPLICATION_STATUS_UPDATED, app2.getId()));
        notificationRepository.save(new Notification(c1, "Offer Selected",
            "Congratulations! VerveHealth Tech marked your application as Selected.",
            NotificationType.APPLICATION_STATUS_UPDATED, app3.getId()));
        notificationRepository.save(new Notification(r1, "New Application Received",
            "Aarav Sharma applied for Senior Full-Stack Java & React Engineer.",
            NotificationType.APPLICATION_SUBMITTED, app1.getId()));
    }

    private User createUser(String fullName, String email, String rawPassword, Role role) {
        return userRepository.save(new User(fullName, email, passwordEncoder.encode(rawPassword), role));
    }

    private void createRecruiterProfile(
        User user, String companyName, String description, String website,
        String industry, String location, String size
    ) {
        RecruiterProfile rp = new RecruiterProfile(user);
        rp.setCompanyName(companyName);
        rp.setCompanyDescription(description);
        rp.setWebsite(website);
        rp.setIndustry(industry);
        rp.setCompanyLocation(location);
        rp.setCompanySize(size);
        recruiterProfileRepository.save(rp);
    }

    private void addSkills(CandidateProfile profile, List<String> names) {
        for (String name : names) {
            Skill skill = skillRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> skillRepository.save(new Skill(name)));
            profile.getCandidateSkills().add(new CandidateSkill(profile, skill, "Advanced"));
        }
    }

    private void addEducation(
        CandidateProfile profile, String inst, String degree, String field,
        LocalDate start, LocalDate end, String grade
    ) {
        Education edu = new Education();
        edu.setCandidateProfile(profile);
        edu.setInstitution(inst);
        edu.setDegree(degree);
        edu.setFieldOfStudy(field);
        edu.setStartDate(start);
        edu.setEndDate(end);
        edu.setGrade(grade);
        profile.getEducations().add(edu);
    }

    private void addExperience(
        CandidateProfile profile, String company, String title, String location,
        LocalDate start, LocalDate end, boolean current, String desc
    ) {
        Experience exp = new Experience();
        exp.setCandidateProfile(profile);
        exp.setCompanyName(company);
        exp.setJobTitle(title);
        exp.setLocation(location);
        exp.setStartDate(start);
        exp.setEndDate(end);
        exp.setCurrent(current);
        exp.setDescription(desc);
        profile.getExperiences().add(exp);
    }

    private Job buildJob(
        User recruiter, String title, String companyName, String location,
        WorkMode workMode, EmploymentType empType, ExperienceLevel expLevel, String category,
        int salMin, int salMax, String skills, String desc, String resp, String req, int daysUntilDeadline
    ) {
        Job job = new Job();
        job.setRecruiter(recruiter);
        job.setTitle(title);
        job.setCompanyName(companyName);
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
        job.setResponsibilities(resp);
        job.setRequirements(req);
        job.setApplicationDeadline(LocalDate.now().plusDays(daysUntilDeadline));
        job.setActive(true);
        return job;
    }

    private Application createApplication(
        Job job, User candidate, String resumeUrl, String resumeName,
        String coverLetter, ApplicationStatus status, String notes
    ) {
        Application app = new Application();
        app.setJob(job);
        app.setCandidate(candidate);
        app.setResumeUrl(resumeUrl);
        app.setResumeOriginalName(resumeName);
        app.setCoverLetter(coverLetter);
        app.setStatus(status);
        app.setRecruiterNotes(notes);
        return applicationRepository.save(app);
    }

    private String ensureSamplePdf() throws Exception {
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
}
