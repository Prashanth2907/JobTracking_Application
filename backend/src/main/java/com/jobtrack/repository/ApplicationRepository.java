package com.jobtrack.repository;

import com.jobtrack.entity.Application;
import com.jobtrack.enums.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByCandidateIdOrderByCreatedAtDesc(Long candidateId);
    List<Application> findByJobIdOrderByCreatedAtDesc(Long jobId);
    List<Application> findByJobRecruiterIdOrderByCreatedAtDesc(Long recruiterId);
    List<Application> findAllByOrderByCreatedAtDesc();

    boolean existsByJobIdAndCandidateId(Long jobId, Long candidateId);
    Optional<Application> findByJobIdAndCandidateId(Long jobId, Long candidateId);

    long countByCandidateId(Long candidateId);
    long countByCandidateIdAndStatus(Long candidateId, ApplicationStatus status);
    long countByJobId(Long jobId);
    long countByJobRecruiterId(Long recruiterId);
    long countByJobRecruiterIdAndStatus(Long recruiterId, ApplicationStatus status);

    @Query("SELECT a.status, COUNT(a) FROM Application a WHERE a.job.recruiter.id = :recruiterId GROUP BY a.status")
    List<Object[]> countByStatusForRecruiter(@Param("recruiterId") Long recruiterId);

    @Query("SELECT a.status, COUNT(a) FROM Application a WHERE a.candidate.id = :candidateId GROUP BY a.status")
    List<Object[]> countByStatusForCandidate(@Param("candidateId") Long candidateId);

    @Query("SELECT a.status, COUNT(a) FROM Application a GROUP BY a.status")
    List<Object[]> countAllByStatus();
}
