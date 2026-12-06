package com.jobtrack.service;

import com.jobtrack.dto.SavedJobResponse;
import com.jobtrack.entity.Job;
import com.jobtrack.entity.SavedJob;
import com.jobtrack.entity.User;
import com.jobtrack.enums.Role;
import com.jobtrack.exception.ForbiddenException;
import com.jobtrack.exception.ResourceNotFoundException;
import com.jobtrack.repository.JobRepository;
import com.jobtrack.repository.SavedJobRepository;
import com.jobtrack.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SavedJobService {

    private final SavedJobRepository savedJobRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final JobService jobService;

    public SavedJobService(
        SavedJobRepository savedJobRepository,
        JobRepository jobRepository,
        UserRepository userRepository,
        JobService jobService
    ) {
        this.savedJobRepository = savedJobRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.jobService = jobService;
    }

    @Transactional
    public SavedJobResponse saveJob(Long jobId, Long candidateId) {
        User candidate = userRepository.findById(candidateId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (candidate.getRole() != Role.CANDIDATE) {
            throw new ForbiddenException("Only candidates can save jobs");
        }
        Job job = jobRepository.findById(jobId)
            .orElseThrow(() -> new ResourceNotFoundException("Job listing not found"));

        SavedJob saved = savedJobRepository.findByCandidateIdAndJobId(candidateId, jobId)
            .orElseGet(() -> savedJobRepository.save(new SavedJob(candidate, job)));

        return new SavedJobResponse(saved.getId(), saved.getCreatedAt(), jobService.toResponse(job, candidateId));
    }

    @Transactional
    public void removeSavedJob(Long jobId, Long candidateId) {
        savedJobRepository.deleteByCandidateIdAndJobId(candidateId, jobId);
    }

    @Transactional(readOnly = true)
    public List<SavedJobResponse> getSavedJobs(Long candidateId) {
        return savedJobRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId)
            .stream()
            .map(s -> new SavedJobResponse(s.getId(), s.getCreatedAt(), jobService.toResponse(s.getJob(), candidateId)))
            .toList();
    }
}
