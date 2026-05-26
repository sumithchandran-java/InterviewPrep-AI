package com.interviewprep.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsResponse {
    private Integer problemsSolved;
    private Integer totalSubmissions;
    private Double accuracyRate;
    private Map<String, Long> difficultyBreakdown;
    private Map<String, Long> categoryBreakdown;
    private List<Map<String, Object>> submissionCalendar; // for activity heatmap [{ "date": "2026-05-26", "count": 5 }]
    private List<String> weakTopics;
    private List<ProblemDto> recommendations;
    private Integer readinessScore;
}
