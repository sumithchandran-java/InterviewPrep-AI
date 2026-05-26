package com.interviewprep.controller;

import com.interviewprep.dto.SubmissionDto;
import com.interviewprep.dto.SubmissionRequest;
import com.interviewprep.entity.User;
import com.interviewprep.service.AuthService;
import com.interviewprep.service.SubmissionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {

    private final SubmissionService submissionService;
    private final AuthService authService;

    public SubmissionController(SubmissionService submissionService, AuthService authService) {
        this.submissionService = submissionService;
        this.authService = authService;
    }

    @PostMapping
    public ResponseEntity<SubmissionDto> submitSolution(@Valid @RequestBody SubmissionRequest request) {
        User user = authService.getCurrentUser();
        SubmissionDto submissionDto = submissionService.submitSolution(
                request.getProblemId(),
                request.getCode(),
                request.getLanguage(),
                user
        );
        return ResponseEntity.ok(submissionDto);
    }

    @GetMapping
    public ResponseEntity<Page<SubmissionDto>> getUserSubmissions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User user = authService.getCurrentUser();
        Pageable pageable = PageRequest.of(page, size, Sort.by("submittedAt").descending());
        return ResponseEntity.ok(submissionService.getUserSubmissions(user, pageable));
    }

    @GetMapping("/problem/{problemId}")
    public ResponseEntity<List<SubmissionDto>> getProblemHistory(@PathVariable Long problemId) {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(submissionService.getProblemHistory(problemId, user));
    }
}
