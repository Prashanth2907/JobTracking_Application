package com.jobtrack.repository;

import com.jobtrack.entity.Interview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InterviewRepository extends JpaRepository<Interview, Long> {
    List<Interview> findByApplicationIdOrderByScheduledAtAsc(Long applicationId);
    List<Interview> findByApplicationCandidateIdOrderByScheduledAtAsc(Long candidateId);
    List<Interview> findByApplicationJobRecruiterIdOrderByScheduledAtAsc(Long recruiterId);
}
