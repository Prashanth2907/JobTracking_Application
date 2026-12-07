package com.jobtrack;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtrack.dto.*;
import com.jobtrack.entity.User;
import com.jobtrack.enums.*;
import com.jobtrack.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AdminAndDemoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void publicAdminRegistrationIsForbidden() throws Exception {
        RegisterRequest req = new RegisterRequest(
            "Escalation Attempt",
            "hack.admin@test.com",
            "Password123!",
            "Password123!",
            Role.ADMIN,
            null
        );
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isForbidden());
        assertFalse(userRepository.existsByEmailIgnoreCase("hack.admin@test.com"));
    }

    @Test
    void primaryAdminInitializedWithBcryptAndEnforcesRbacAndModeration() throws Exception {
        User admin = userRepository.findByEmailIgnoreCase("admin@test.jobtrack.dev")
            .orElseThrow();
        assertEquals(Role.ADMIN, admin.getRole());
        assertFalse(admin.isDemoAccount());
        assertTrue(passwordEncoder.matches("TestAdminPass123!", admin.getPassword()));

        String adminToken = loginAndGetToken("admin@test.jobtrack.dev", "TestAdminPass123!");

        // Register real candidate & recruiter
        MvcResult recReg = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new RegisterRequest(
                    "Real Recruiter", "real.rec.rbac@test.com", "StrongPass123!", "StrongPass123!", Role.RECRUITER, "RealCo"
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode recNode = objectMapper.readTree(recReg.getResponse().getContentAsString());
        String recToken = recNode.get("accessToken").asText();
        long recId = recNode.get("user").get("id").asLong();

        MvcResult candReg = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new RegisterRequest(
                    "Real Candidate", "real.cand.rbac@test.com", "StrongPass123!", "StrongPass123!", Role.CANDIDATE, null
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode candNode = objectMapper.readTree(candReg.getResponse().getContentAsString());
        String candToken = candNode.get("accessToken").asText();
        long candId = candNode.get("user").get("id").asLong();

        // Candidate and Recruiter cannot access Admin APIs
        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + candToken))
            .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + recToken))
            .andExpect(status().isForbidden());

        // Real Admin accesses dashboard and users
        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalAdmins").isNumber());

        // Real recruiter posts a job
        JobRequest jobReq = new JobRequest(
            "Real Recruiter Posting", "RealCo", "Boston, MA", WorkMode.ONSITE, EmploymentType.FULL_TIME,
            ExperienceLevel.MID, "Software Engineering", BigDecimal.valueOf(100000), BigDecimal.valueOf(130000),
            "USD", List.of("Java"), "Real job description", null, null, LocalDate.now().plusDays(15), true
        );
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                .header("Authorization", "Bearer " + recToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(jobReq)))
            .andExpect(status().isCreated())
            .andReturn();
        long realJobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        // Demo Admin CANNOT block real user or moderate/delete real job
        String demoAdminToken = loginDemo(Role.ADMIN);
        mockMvc.perform(patch("/api/admin/users/" + candId + "/status")
                .header("Authorization", "Bearer " + demoAdminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AdminUserStatusUpdateRequest(false, true))))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/jobs/" + realJobId + "/moderation")
                .header("Authorization", "Bearer " + demoAdminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AdminJobModerationRequest(JobApprovalStatus.REJECTED, "Demo attempt"))))
            .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/jobs/" + realJobId)
                .header("Authorization", "Bearer " + demoAdminToken))
            .andExpect(status().isForbidden());

        // Real Admin CAN reject job and block candidate, and blocked candidate's token is rejected immediately
        mockMvc.perform(patch("/api/admin/jobs/" + realJobId + "/moderation")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AdminJobModerationRequest(JobApprovalStatus.REJECTED, "Policy check"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.approvalStatus").value("REJECTED"))
            .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(patch("/api/admin/users/" + candId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AdminUserStatusUpdateRequest(false, true))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.blocked").value(true));

        // Blocked user loses access immediately even with existing JWT, and login is rejected
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + candToken))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("real.cand.rbac@test.com", "StrongPass123!"))))
            .andExpect(status().isForbidden());

        // Clean up job via Real Admin
        mockMvc.perform(delete("/api/admin/jobs/" + realJobId).header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isNoContent());
        assertNotNull(recId);
    }

    @Test
    void demoLoginWorksForAllThreeRolesAndDemoAdminCanModerateDemoJobs() throws Exception {
        mockMvc.perform(get("/api/auth/demo-status"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.enabled").value(true))
            .andExpect(jsonPath("$.roles.CANDIDATE").value(true))
            .andExpect(jsonPath("$.roles.RECRUITER").value(true))
            .andExpect(jsonPath("$.roles.ADMIN").value(true));

        String demoCandToken = loginDemo(Role.CANDIDATE);
        String demoRecToken = loginDemo(Role.RECRUITER);
        String demoAdminToken = loginDemo(Role.ADMIN);

        mockMvc.perform(get("/api/dashboard/candidate").header("Authorization", "Bearer " + demoCandToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalApplications").value(2));

        mockMvc.perform(get("/api/dashboard/recruiter").header("Authorization", "Bearer " + demoRecToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalJobsPosted").value(4));

        MvcResult pendingRes = mockMvc.perform(get("/api/admin/jobs")
                .param("approvalStatus", "PENDING")
                .header("Authorization", "Bearer " + demoAdminToken))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode pendingArr = objectMapper.readTree(pendingRes.getResponse().getContentAsString());
        assertTrue(pendingArr.size() >= 1);
        long pendingDemoJobId = pendingArr.get(0).get("id").asLong();

        // Demo Admin CAN approve a demo job
        mockMvc.perform(patch("/api/admin/jobs/" + pendingDemoJobId + "/moderation")
                .header("Authorization", "Bearer " + demoAdminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AdminJobModerationRequest(JobApprovalStatus.APPROVED, "Approved in Demo Mode"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.approvalStatus").value("APPROVED"));
    }

    private String loginDemo(Role role) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/demo-login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("role", role.name()))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.demoAccount").value(true))
            .andExpect(jsonPath("$.user.role").value(role.name()))
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
