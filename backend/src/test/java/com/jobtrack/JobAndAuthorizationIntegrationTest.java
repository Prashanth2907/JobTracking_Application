package com.jobtrack;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtrack.dto.JobRequest;
import com.jobtrack.dto.RegisterRequest;
import com.jobtrack.enums.EmploymentType;
import com.jobtrack.enums.ExperienceLevel;
import com.jobtrack.enums.Role;
import com.jobtrack.enums.WorkMode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class JobAndAuthorizationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String registerAndGetToken(String name, String email, Role role, String company) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, "StrongPass123!", "StrongPass123!", role, company);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void recruiterCrudSearchSavedJobsAndOwnershipGuards() throws Exception {
        String rec1Token = registerAndGetToken("Rec One", "rec1.jobs@test.com", Role.RECRUITER, "Alpha Tech");
        String rec2Token = registerAndGetToken("Rec Two", "rec2.jobs@test.com", Role.RECRUITER, "Beta Corp");
        String candToken = registerAndGetToken("Cand User", "cand.jobs@test.com", Role.CANDIDATE, null);

        JobRequest jobReq = new JobRequest(
            "Staff Spring Boot Architect",
            "Alpha Tech",
            "Seattle, WA",
            WorkMode.HYBRID,
            EmploymentType.FULL_TIME,
            ExperienceLevel.LEAD,
            "Backend & Cloud",
            BigDecimal.valueOf(160000),
            BigDecimal.valueOf(200000),
            "USD",
            List.of("Java 17", "Spring Boot", "MySQL"),
            "Architect distributed Java microservices.",
            "Lead backend design",
            "6+ years Java",
            LocalDate.now().plusDays(30),
            true
        );

        // Candidate cannot create job -> 403 Forbidden
        mockMvc.perform(post("/api/jobs")
                .header("Authorization", "Bearer " + candToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(jobReq)))
            .andExpect(status().isForbidden());

        // Recruiter 1 creates job -> 201 Created
        MvcResult created = mockMvc.perform(post("/api/jobs")
                .header("Authorization", "Bearer " + rec1Token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(jobReq)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Staff Spring Boot Architect"))
            .andReturn();

        JsonNode createdNode = objectMapper.readTree(created.getResponse().getContentAsString());
        long jobId = createdNode.get("id").asLong();

        // Recruiter 2 cannot modify or delete Recruiter 1's job -> 403 Forbidden
        mockMvc.perform(put("/api/jobs/" + jobId)
                .header("Authorization", "Bearer " + rec2Token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(jobReq)))
            .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/jobs/" + jobId)
                .header("Authorization", "Bearer " + rec2Token))
            .andExpect(status().isForbidden());

        // Search filters find the job
        mockMvc.perform(get("/api/jobs")
                .param("keyword", "Spring Boot")
                .param("workMode", "HYBRID"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content[0].title").value("Staff Spring Boot Architect"));

        // Candidate saves and removes job
        mockMvc.perform(post("/api/saved-jobs/" + jobId)
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isCreated());

        mockMvc.perform(get("/api/saved-jobs")
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].job.id").value(jobId));

        mockMvc.perform(delete("/api/saved-jobs/" + jobId)
                .header("Authorization", "Bearer " + candToken))
            .andExpect(status().isNoContent());
    }
}
