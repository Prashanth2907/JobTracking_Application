package com.jobtrack.service;

import com.jobtrack.dto.AuthResponse;
import com.jobtrack.dto.LoginRequest;
import com.jobtrack.dto.RegisterRequest;
import com.jobtrack.dto.UserResponse;
import com.jobtrack.entity.CandidateProfile;
import com.jobtrack.entity.RecruiterProfile;
import com.jobtrack.entity.User;
import com.jobtrack.enums.Role;
import com.jobtrack.exception.BadRequestException;
import com.jobtrack.exception.DuplicateResourceException;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.CandidateProfileRepository;
import com.jobtrack.repository.RecruiterProfileRepository;
import com.jobtrack.repository.UserRepository;
import com.jobtrack.security.JwtService;
import com.jobtrack.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final boolean demoLoginEnabled;

    public AuthService(
        UserRepository userRepository,
        CandidateProfileRepository candidateProfileRepository,
        RecruiterProfileRepository recruiterProfileRepository,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService,
        @Value("${app.demo.enabled:true}") boolean demoLoginEnabled
    ) {
        this.userRepository = userRepository;
        this.candidateProfileRepository = candidateProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.demoLoginEnabled = demoLoginEnabled;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.role() == Role.ADMIN) {
            throw new ForbiddenException("Administrator accounts cannot be registered publicly");
        }
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        User user = new User(
            request.fullName().trim(),
            normalizedEmail,
            passwordEncoder.encode(request.password()),
            request.role()
        );
        user = userRepository.save(user);

        String companyName = null;
        if (request.role() == Role.CANDIDATE) {
            candidateProfileRepository.save(new CandidateProfile(user));
        } else {
            RecruiterProfile recruiterProfile = new RecruiterProfile(user);
            companyName = (request.companyName() != null && !request.companyName().isBlank())
                ? request.companyName().trim()
                : request.fullName().trim() + " Recruiting";
            recruiterProfile.setCompanyName(companyName);
            recruiterProfileRepository.save(recruiterProfile);
        }

        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, toUserResponse(user, null, companyName));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                request.email().trim().toLowerCase(),
                request.password()
            )
        );
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
            .orElseThrow(() -> new ResourceNotFoundException("User account not found"));

        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, buildUserResponse(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse demoLogin(Role role) {
        if (!demoLoginEnabled) {
            throw new ForbiddenException("Demo login is disabled in this environment");
        }
        if (role == null) {
            throw new BadRequestException("Demo role is required");
        }
        User demoUser = userRepository.findFirstByRoleAndDemoAccountTrue(role)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Demo account for " + role.name() + " is not configured on the server"
            ));
        if (demoUser.isBlocked()) {
            throw new LockedException("Demo account is currently blocked");
        }
        if (!demoUser.isEnabled()) {
            throw new DisabledException("Demo account is currently disabled");
        }

        UserPrincipal principal = new UserPrincipal(demoUser);
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, buildUserResponse(demoUser));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDemoStatus() {
        Map<String, Boolean> available = new LinkedHashMap<>();
        available.put("CANDIDATE", demoLoginEnabled && userRepository.findFirstByRoleAndDemoAccountTrue(Role.CANDIDATE).isPresent());
        available.put("RECRUITER", demoLoginEnabled && userRepository.findFirstByRoleAndDemoAccountTrue(Role.RECRUITER).isPresent());
        available.put("ADMIN", demoLoginEnabled && userRepository.findFirstByRoleAndDemoAccountTrue(Role.ADMIN).isPresent());
        return Map.of("enabled", demoLoginEnabled, "roles", available);
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        return buildUserResponse(user);
    }

    private UserResponse buildUserResponse(User user) {
        String avatarUrl = null;
        String companyName = null;
        if (user.getRole() == Role.CANDIDATE) {
            avatarUrl = candidateProfileRepository.findByUserId(user.getId())
                .map(CandidateProfile::getProfilePictureUrl)
                .orElse(null);
        } else if (user.getRole() == Role.RECRUITER) {
            RecruiterProfile rp = recruiterProfileRepository.findByUserId(user.getId()).orElse(null);
            if (rp != null) {
                avatarUrl = rp.getCompanyLogoUrl();
                companyName = rp.getCompanyName();
            }
        }
        return toUserResponse(user, avatarUrl, companyName);
    }

    private UserResponse toUserResponse(User user, String avatarUrl, String companyName) {
        return new UserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getRole(),
            avatarUrl,
            companyName,
            user.isDemoAccount(),
            user.isEnabled(),
            user.isBlocked(),
            user.getCreatedAt()
        );
    }
}
