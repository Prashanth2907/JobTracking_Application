package com.jobtrack.repository;

import com.jobtrack.entity.Education;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EducationRepository extends JpaRepository<Education, Long> {
    List<Education> findByCandidateProfileIdOrderByStartDateDesc(Long candidateProfileId);
}
