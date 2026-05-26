package com.interviewprep.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SubmissionDto {
    private Long id;
    private Long userId;
    private String userName;
    private Long problemId;
    private String problemTitle;
    private String code;
    private String language;
    private String status; // ACCEPTED, WRONG_ANSWER, COMPILE_ERROR, etc.
    private Long executionTimeMs;
    private Integer passedTestCases;
    private Integer totalTestCases;
    private String errorMessage;
    private LocalDateTime submittedAt;
}
