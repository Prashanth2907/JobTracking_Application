package com.jobtrack.repository;

import com.jobtrack.entity.CandidateSkill;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CandidateSkillRepository extends JpaRepository<CandidateSkill, Long> {
    void deleteByCandidateProfileId(Long candidateProfileId);
}
