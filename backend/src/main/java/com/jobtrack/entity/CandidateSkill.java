package com.jobtrack.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "candidate_skills",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_candidate_skill", columnNames = {"candidate_profile_id", "skill_id"})
    }
)
public class CandidateSkill extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_profile_id", nullable = false)
    private CandidateProfile candidateProfile;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(length = 40)
    private String proficiency = "Intermediate";

    public CandidateSkill() {}

    public CandidateSkill(CandidateProfile candidateProfile, Skill skill, String proficiency) {
        this.candidateProfile = candidateProfile;
        this.skill = skill;
        this.proficiency = proficiency != null ? proficiency : "Intermediate";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public CandidateProfile getCandidateProfile() { return candidateProfile; }
    public void setCandidateProfile(CandidateProfile candidateProfile) { this.candidateProfile = candidateProfile; }

    public Skill getSkill() { return skill; }
    public void setSkill(Skill skill) { this.skill = skill; }

    public String getProficiency() { return proficiency; }
    public void setProficiency(String proficiency) { this.proficiency = proficiency; }
}
