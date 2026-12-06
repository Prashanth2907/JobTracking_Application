package com.jobtrack.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "skills",
    indexes = {
        @Index(name = "idx_skill_name", columnList = "name", unique = true)
    }
)
public class Skill extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    public Skill() {}

    public Skill(String name) {
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
