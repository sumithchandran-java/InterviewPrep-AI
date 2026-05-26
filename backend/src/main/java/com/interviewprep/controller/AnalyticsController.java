package com.interviewprep.controller;

import com.interviewprep.dto.AnalyticsResponse;
import com.interviewprep.entity.User;
import com.interviewprep.service.AnalyticsService;
import com.interviewprep.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final AuthService authService;

    public AnalyticsController(AnalyticsService analyticsService, AuthService authService) {
        this.analyticsService = analyticsService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<AnalyticsResponse> getUserAnalytics() {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(analyticsService.getUserAnalytics(user));
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<List<AnalyticsService.GlobalLeaderboardEntry>> getGlobalLeaderboard() {
        return ResponseEntity.ok(analyticsService.getGlobalLeaderboard());
    }
}
