package com.jobtrack.repository;

import com.jobtrack.entity.Experience;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExperienceRepository extends JpaRepository<Experience, Long> {
    List<Experience> findByCandidateProfileIdOrderByStartDateDesc(Long candidateProfileId);
}
