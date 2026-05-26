package com.interviewprep.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProblemDto {
    private Long id;
    private String title;
    private String description;
    private String difficulty; // EASY, MEDIUM, HARD
    private String category;   // ARRAYS, STRINGS, etc.
    private String tags;
    private String constraints;
    private String examples;
    private String defaultCodeJava;
    private String testCases; // JSON array of test cases
    private String testRunnerJava;
    private String companies;
}
