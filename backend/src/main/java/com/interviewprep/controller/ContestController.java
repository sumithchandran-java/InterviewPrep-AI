package com.interviewprep.controller;

import com.interviewprep.dto.ContestDto;
import com.interviewprep.dto.CreateContestRequest;
import com.interviewprep.entity.User;
import com.interviewprep.service.AuthService;
import com.interviewprep.service.ContestService;
import com.interviewprep.service.SubmissionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/contests")
public class ContestController {

    private final ContestService contestService;
    private final AuthService authService;

    public ContestController(ContestService contestService, AuthService authService) {
        this.contestService = contestService;
        this.authService = authService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ContestDto> createContest(@RequestBody CreateContestRequest request) {
        ContestDto dto = new ContestDto();
        dto.setTitle(request.getTitle());
        dto.setDescription(request.getDescription());
        dto.setStartTime(request.getStartTime());
        dto.setEndTime(request.getEndTime());
        dto.setDurationMinutes(request.getDurationMinutes());
        
        ContestDto created = contestService.createContest(dto, request.getProblemIds());
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ContestDto>> getContests() {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(contestService.getContests(user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContestDto> getContestDetails(@PathVariable Long id) {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(contestService.getContestDetails(id, user));
    }

    @PostMapping("/{id}/register")
    public ResponseEntity<Void> registerForContest(@PathVariable Long id) {
        User user = authService.getCurrentUser();
        contestService.registerUser(id, user);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/leaderboard")
    public ResponseEntity<List<SubmissionService.LeaderboardEntry>> getLeaderboard(@PathVariable Long id) {
        return ResponseEntity.ok(contestService.getLeaderboard(id));
    }
}
