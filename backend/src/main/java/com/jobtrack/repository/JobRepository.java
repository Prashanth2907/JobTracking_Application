package com.jobtrack.repository;

import com.jobtrack.entity.Job;
import com.jobtrack.enums.JobApprovalStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long>, JpaSpecificationExecutor<Job> {
    Page<Job> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId, Pageable pageable);
    List<Job> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);
    List<Job> findAllByOrderByCreatedAtDesc();
    long countByRecruiterId(Long recruiterId);
    long countByRecruiterIdAndActiveTrue(Long recruiterId);
    long countByActiveTrue();
    long countByActiveTrueAndApprovalStatus(JobApprovalStatus approvalStatus);
    long countByApprovalStatus(JobApprovalStatus approvalStatus);
    List<Job> findTop6ByActiveTrueAndApprovalStatusOrderByCreatedAtDesc(JobApprovalStatus approvalStatus);
    List<Job> findTop6ByActiveTrueOrderByCreatedAtDesc();

    @Query("SELECT j.category, COUNT(j) FROM Job j WHERE j.active = true AND j.approvalStatus = com.jobtrack.enums.JobApprovalStatus.APPROVED GROUP BY j.category ORDER BY COUNT(j) DESC")
    List<Object[]> countActiveJobsByCategory();

    @Query("SELECT COUNT(DISTINCT j.companyName) FROM Job j WHERE j.active = true AND j.approvalStatus = com.jobtrack.enums.JobApprovalStatus.APPROVED")
    long countDistinctActiveCompanies();
}
