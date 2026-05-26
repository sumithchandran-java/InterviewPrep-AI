package com.interviewprep.executor;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionResult {
    private boolean compiled;
    private String compileError;
    private int passedTestCases;
    private int totalTestCases;
    private String status; // ACCEPTED, WRONG_ANSWER, COMPILE_ERROR, RUNTIME_ERROR, TIME_LIMIT_EXCEEDED
    private String errorMessage;
    private long executionTimeMs;
}
