package com.interviewprep.controller;

import com.interviewprep.dto.AnswerSubmitRequest;
import com.interviewprep.dto.InterviewQuestionDto;
import com.interviewprep.dto.InterviewResponseDto;
import com.interviewprep.entity.User;
import com.interviewprep.service.AiInterviewService;
import com.interviewprep.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/interview")
public class AiInterviewController {

    private final AiInterviewService aiInterviewService;
    private final AuthService authService;

    public AiInterviewController(AiInterviewService aiInterviewService, AuthService authService) {
        this.aiInterviewService = aiInterviewService;
        this.authService = authService;
    }

    @GetMapping("/question")
    public ResponseEntity<InterviewQuestionDto> getRandomQuestion(@RequestParam String category) {
        return ResponseEntity.ok(aiInterviewService.getRandomQuestion(category));
    }

    @PostMapping("/answer")
    public ResponseEntity<InterviewResponseDto> submitAnswer(@Valid @RequestBody AnswerSubmitRequest request) {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(aiInterviewService.submitAnswer(request, user));
    }

    @GetMapping("/history")
    public ResponseEntity<List<InterviewResponseDto>> getUserInterviewHistory() {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(aiInterviewService.getUserInterviewHistory(user));
    }
}
