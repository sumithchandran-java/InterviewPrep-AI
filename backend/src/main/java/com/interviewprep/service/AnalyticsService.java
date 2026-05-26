package com.interviewprep.service;

import com.interviewprep.dto.AnalyticsResponse;
import com.interviewprep.dto.ProblemDto;
import com.interviewprep.entity.*;
import com.interviewprep.repository.*;
import com.interviewprep.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final SubmissionRepository submissionRepository;
    private final CodingProblemRepository problemRepository;
    private final CodingProblemService problemService;
    private final InterviewResponseRepository interviewResponseRepository;
    private final UserRepository userRepository;

    public AnalyticsService(SubmissionRepository submissionRepository,
                            CodingProblemRepository problemRepository,
                            CodingProblemService problemService,
                            InterviewResponseRepository interviewResponseRepository,
                            UserRepository userRepository) {
        this.submissionRepository = submissionRepository;
        this.problemRepository = problemRepository;
        this.problemService = problemService;
        this.interviewResponseRepository = interviewResponseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse getUserAnalytics(User user) {
        List<Submission> allSubmissions = submissionRepository.findByUserOrderBySubmittedAtDesc(user);
        
        // 1. Solve metrics
        int totalSubmissions = allSubmissions.size();
        Set<Long> solvedProblemIds = allSubmissions.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());
        int problemsSolved = solvedProblemIds.size();

        double accuracyRate = 0.0;
        if (totalSubmissions > 0) {
            long acceptedSubmissions = allSubmissions.stream()
                    .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                    .count();
            accuracyRate = (double) acceptedSubmissions / totalSubmissions * 100.0;
        }

        // 2. Difficulty breakdown
        Map<String, Long> difficultyBreakdown = allSubmissions.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                // Filter unique problems solved to get accurate breakdown
                .collect(Collectors.toMap(
                        s -> s.getProblem().getId(),
                        s -> s,
                        (s1, s2) -> s1 // keep first
                ))
                .values()
                .stream()
                .collect(Collectors.groupingBy(
                        s -> s.getProblem().getDifficulty().name(),
                        Collectors.counting()
                ));
        
        // Ensure all difficulties are present in the map
        for (Difficulty diff : Difficulty.values()) {
            difficultyBreakdown.putIfAbsent(diff.name(), 0L);
        }

        // 3. Category breakdown
        Map<String, Long> categoryBreakdown = allSubmissions.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .collect(Collectors.toMap(
                        s -> s.getProblem().getId(),
                        s -> s,
                        (s1, s2) -> s1
                ))
                .values()
                .stream()
                .collect(Collectors.groupingBy(
                        s -> s.getProblem().getCategory().name(),
                        Collectors.counting()
                ));

        for (Category cat : Category.values()) {
            categoryBreakdown.putIfAbsent(cat.name(), 0L);
        }

        // 4. Submission Calendar (Heatmap data)
        // Group submissions by date string "YYYY-MM-DD"
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, Long> dateGroupMap = allSubmissions.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getSubmittedAt().format(formatter),
                        Collectors.counting()
                ));
        
        List<Map<String, Object>> submissionCalendar = dateGroupMap.entrySet().stream()
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("date", entry.getKey());
                    map.put("count", entry.getValue());
                    return map;
                })
                .collect(Collectors.toList());

        // 5. Weak topic detection & recommendations
        List<String> weakTopics = detectWeakTopics(allSubmissions);
        List<ProblemDto> recommendations = getRecommendations(user, weakTopics);

        // 6. Interview Readiness Score
        int readinessScore = calculateReadinessScore(user, problemsSolved, accuracyRate, allSubmissions);

        return new AnalyticsResponse(
                problemsSolved,
                totalSubmissions,
                accuracyRate,
                difficultyBreakdown,
                categoryBreakdown,
                submissionCalendar,
                weakTopics,
                recommendations,
                readinessScore
        );
    }

    private List<String> detectWeakTopics(List<Submission> submissions) {
        // Compute accuracy ratio for each category
        Map<Category, List<Submission>> categorySubmissions = submissions.stream()
                .collect(Collectors.groupingBy(s -> s.getProblem().getCategory()));

        Map<String, Double> categoryAccuracy = new HashMap<>();

        for (Category cat : Category.values()) {
            List<Submission> subList = categorySubmissions.get(cat);
            if (subList == null || subList.isEmpty()) {
                // If never submitted, accuracy is 0 (we want to prompt practice)
                categoryAccuracy.put(cat.name(), 0.0);
            } else {
                long accepted = subList.stream().filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED).count();
                double acc = (double) accepted / subList.size();
                categoryAccuracy.put(cat.name(), acc);
            }
        }

        // Sort categories by lowest accuracy
        return categoryAccuracy.entrySet().stream()
                .sorted(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());
    }

    private List<ProblemDto> getRecommendations(User user, List<String> weakTopics) {
        List<CodingProblem> allProblems = problemRepository.findAll();
        
        // Find which problem IDs the user solved
        List<Submission> allSubmissions = submissionRepository.findByUserOrderBySubmittedAtDesc(user);
        Set<Long> solvedIds = allSubmissions.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());

        List<ProblemDto> recommendations = new ArrayList<>();

        // Recommend up to 4 unsolved problems prioritizing weak topics
        for (String topicStr : weakTopics) {
            Category cat = Category.valueOf(topicStr);
            List<CodingProblem> topicProblems = allProblems.stream()
                    .filter(p -> p.getCategory() == cat)
                    .filter(p -> !solvedIds.contains(p.getId()))
                    .limit(2) // Max 2 per weak topic to diversify
                    .collect(Collectors.toList());

            for (CodingProblem p : topicProblems) {
                if (recommendations.size() < 4) {
                    recommendations.add(problemService.mapToDto(p));
                }
            }
            if (recommendations.size() >= 4) break;
        }

        // Fallback: If not enough recommended problems in weak categories, recommend any unsolved
        if (recommendations.size() < 4) {
            List<CodingProblem> randomUnsolved = allProblems.stream()
                    .filter(p -> !solvedIds.contains(p.getId()))
                    .limit(4 - recommendations.size())
                    .collect(Collectors.toList());
            for (CodingProblem p : randomUnsolved) {
                recommendations.add(problemService.mapToDto(p));
            }
        }

        return recommendations;
    }

    private int calculateReadinessScore(User user, int problemsSolved, double accuracyRate, List<Submission> submissions) {
        // Weight 1: Coding Problems Solved (Max 40 points)
        // Assume 20 solved questions is "ready" (e.g. 2 points per question solved)
        double solvesScore = Math.min(40.0, problemsSolved * 2.0);

        // Weight 2: Coding accuracy (Max 20 points)
        // e.g. accuracy * 0.20
        double accuracyScore = accuracyRate * 0.20;

        // Weight 3: Mock Interview Average Score (Max 20 points)
        List<InterviewResponse> interviewResponses = interviewResponseRepository.findByUserOrderByCreatedAtDesc(user);
        double mockScore = 0.0;
        if (!interviewResponses.isEmpty()) {
            double avgMockGrade = interviewResponses.stream()
                    .mapToInt(InterviewResponse::getScore)
                    .average()
                    .orElse(0.0);
            mockScore = (avgMockGrade / 100.0) * 20.0;
        } else {
            // Default 10 points if they haven't taken interviews yet
            mockScore = 10.0;
        }

        // Weight 4: Consistency / Activity in the last 30 days (Max 20 points)
        // Count unique active days in the last 30 days. e.g. 10 active days = full points
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        long activeDays = submissions.stream()
                .filter(s -> s.getSubmittedAt().isAfter(thirtyDaysAgo))
                .map(s -> s.getSubmittedAt().toLocalDate())
                .distinct()
                .count();
        double consistencyScore = Math.min(20.0, activeDays * 2.0);

        double totalScore = solvesScore + accuracyScore + mockScore + consistencyScore;
        return (int) Math.round(totalScore);
    }

    public static class GlobalLeaderboardEntry {
        public String name;
        public int problemsSolved;
        public int readinessScore;
        public double accuracyRate;

        public GlobalLeaderboardEntry(String name, int problemsSolved, int readinessScore, double accuracyRate) {
            this.name = name;
            this.problemsSolved = problemsSolved;
            this.readinessScore = readinessScore;
            this.accuracyRate = accuracyRate;
        }
    }

    @Transactional(readOnly = true)
    public List<GlobalLeaderboardEntry> getGlobalLeaderboard() {
        return userRepository.findAll().stream()
                .map(user -> {
                    List<Submission> submissions = submissionRepository.findByUserOrderBySubmittedAtDesc(user);
                    long solvedCount = submissions.stream()
                            .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                            .map(s -> s.getProblem().getId())
                            .distinct()
                            .count();
                    
                    double accuracy = 0.0;
                    if (!submissions.isEmpty()) {
                        long accepted = submissions.stream()
                                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                                .count();
                        accuracy = (double) accepted / submissions.size() * 100.0;
                    }
                    
                    int score = calculateReadinessScore(user, (int) solvedCount, accuracy, submissions);
                    
                    return new GlobalLeaderboardEntry(user.getName(), (int) solvedCount, score, accuracy);
                })
                .sorted((e1, e2) -> Integer.compare(e2.readinessScore, e1.readinessScore))
                .collect(Collectors.toList());
    }
}
