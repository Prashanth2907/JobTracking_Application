package com.jobtrack;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtrack.dto.*;
import com.jobtrack.enums.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ApplicationWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String register(String name, String email, Role role, String company) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, "StrongPass123!", "StrongPass123!", role, company);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void fullApplicationResumeUploadStatusInterviewAndProfileFlow() throws Exception {
        String recToken = register("Hiring Lead", "rec.app@test.com", Role.RECRUITER, "Orbit Systems");
        String otherRecToken = register("Other Rec", "other.app@test.com", Role.RECRUITER, "Other Co");
        String candToken = register("Alex Applicant", "alex.app@test.com", Role.CANDIDATE, null);

        // 1. Create job
        JobRequest jobReq = new JobRequest(
            "React Frontend Developer",
            "Orbit Systems",
            "Remote",
            WorkMode.REMOTE,
            EmploymentType.FULL_TIME,
            ExperienceLevel.MID,
            "Frontend & UI",
            BigDecimal.valueOf(110000),
            BigDecimal.valueOf(140000),
            "USD",
            List.of("React", "Tailwind CSS"),
            "Build responsive React UIs.",
            null,
            null,
            LocalDate.now().plusDays(20),
            true
        );
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                .header("Authorization", "Bearer " + recToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(jobReq)))
            .andExpect(status().isCreated())
            .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Reject fake non-PDF upload
        MockMultipartFile fakePdf = new MockMultipartFile(
            "resume", "fake.pdf", "application/pdf", "not-actually-pdf".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/applications")
                .file(fakePdf)
                .param("jobId", String.valueOf(jobId))
                .param("coverLetter", "Test")
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isBadRequest());

        // 3. Submit valid PDF application
        MockMultipartFile validPdf = new MockMultipartFile(
            "resume", "alex_cv.pdf", "application/pdf", "%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult appRes = mockMvc.perform(multipart("/api/applications")
                .file(validPdf)
                .param("jobId", String.valueOf(jobId))
                .param("coverLetter", "Excited to join Orbit Systems!")
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("APPLIED"))
            .andReturn();
        long appId = objectMapper.readTree(appRes.getResponse().getContentAsString()).get("id").asLong();

        // 4. Duplicate application prevented -> 409 Conflict
        mockMvc.perform(multipart("/api/applications")
                .file(validPdf)
                .param("jobId", String.valueOf(jobId))
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isConflict());

        // 5. Other recruiter cannot view applications -> 403 Forbidden
        mockMvc.perform(get("/api/jobs/" + jobId + "/applications")
                .header("Authorization", "Bearer " + otherRecToken))
            .andExpect(status().isForbidden());

        // 6. Owning recruiter updates status and schedules interview
        mockMvc.perform(patch("/api/applications/" + appId + "/status")
                .header("Authorization", "Bearer " + recToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                    new ApplicationStatusUpdateRequest(ApplicationStatus.SHORTLISTED, "Strong React skills")
                )))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("SHORTLISTED"));

        mockMvc.perform(post("/api/applications/" + appId + "/interviews")
                .header("Authorization", "Bearer " + recToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                    new InterviewRequest(
                        LocalDateTime.now().plusDays(2),
                        45,
                        InterviewType.TECHNICAL,
                        "https://meet.example.com/room",
                        null,
                        "Live UI pairing"
                    )
                )))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.interviewType").value("TECHNICAL"));

        // 7. Candidate sees INTERVIEW_SCHEDULED and notifications
        mockMvc.perform(get("/api/applications/my")
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].status").value("INTERVIEW_SCHEDULED"));

        mockMvc.perform(get("/api/notifications")
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].title").value("Interview Scheduled"));

        // 8. Candidate updates profile skills & education
        CandidateProfileUpdateRequest profileUpdate = new CandidateProfileUpdateRequest(
            "Alex Applicant",
            "+1 555 0100",
            "Austin, TX",
            "Frontend Engineer",
            "Building fast web apps.",
            "https://alex.dev",
            null,
            null,
            3,
            List.of(new SkillDto("React", "Expert")),
            List.of(new EducationDto(null, "UT Austin", "BS", "CS", LocalDate.of(2018, 8, 1), LocalDate.of(2022, 5, 1), "3.8", null)),
            List.of()
        );
        mockMvc.perform(put("/api/profile")
                .header("Authorization", "Bearer " + candToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(profileUpdate)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.skills[0].name").value("React"));
    }
}
