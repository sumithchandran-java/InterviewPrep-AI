package com.interviewprep.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "coding_problems")
public class CodingProblem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category;

    private String tags; // Comma-separated (e.g. "two-pointers,hashmap")

    @Column(columnDefinition = "TEXT")
    private String constraints;

    @Column(columnDefinition = "TEXT")
    private String examples; // JSON formatted input/output description

    @Column(columnDefinition = "TEXT")
    private String defaultCodeJava; // Starter code template

    @Column(columnDefinition = "TEXT")
    private String testCases; // JSON formatted testcases, e.g. [{"input":"[2,7,11,15]\n9", "expected":"[0,1]"}]

    @Column(columnDefinition = "TEXT")
    private String testRunnerJava; // Main.java runner source

    private String companies; // Comma-separated companies (e.g. "Google,Amazon")

    @CreationTimestamp
    private LocalDateTime createdAt;
}
