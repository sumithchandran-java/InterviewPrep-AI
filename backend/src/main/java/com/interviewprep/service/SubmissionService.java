package com.interviewprep.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.dto.SubmissionDto;
import com.interviewprep.entity.*;
import com.interviewprep.executor.ExecutionResult;
import com.interviewprep.executor.JavaCodeExecutor;
import com.interviewprep.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SubmissionService {

    private static final Logger logger = LoggerFactory.getLogger(SubmissionService.class);

    private final SubmissionRepository submissionRepository;
    private final CodingProblemRepository problemRepository;
    private final JavaCodeExecutor javaCodeExecutor;
    private final RevisionService revisionService;
    private final ContestRepository contestRepository;
    private final ContestParticipantRepository participantRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    public SubmissionService(SubmissionRepository submissionRepository,
                             CodingProblemRepository problemRepository,
                             JavaCodeExecutor javaCodeExecutor,
                             RevisionService revisionService,
                             ContestRepository contestRepository,
                             ContestParticipantRepository participantRepository,
                             SimpMessagingTemplate messagingTemplate) {
        this.submissionRepository = submissionRepository;
        this.problemRepository = problemRepository;
        this.javaCodeExecutor = javaCodeExecutor;
        this.revisionService = revisionService;
        this.contestRepository = contestRepository;
        this.participantRepository = participantRepository;
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = new ObjectMapper();
    }

    @Transactional
    public SubmissionDto submitSolution(Long problemId, String code, String language, User user) {
        CodingProblem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new IllegalArgumentException("Coding problem not found with ID: " + problemId));

        // Get total test cases count
        int totalTestCases = 1;
        try {
            // Count array size of testCases JSON
            if (problem.getTestCases() != null) {
                totalTestCases = objectMapper.readTree(problem.getTestCases()).size();
            }
        } catch (Exception e) {
            // Default to 1 if json parsing fails
        }

        // Execute code inside sandbox
        ExecutionResult result;
        if ("java".equalsIgnoreCase(language)) {
            result = javaCodeExecutor.execute(code, problem.getTestRunnerJava(), totalTestCases);
        } else {
            result = new ExecutionResult();
            result.setStatus("RUNTIME_ERROR");
            result.setErrorMessage("Unsupported language: " + language);
            result.setPassedTestCases(0);
            result.setTotalTestCases(totalTestCases);
        }

        // Create submission entity
        Submission submission = new Submission();
        submission.setUser(user);
        submission.setProblem(problem);
        submission.setCode(code);
        submission.setLanguage(language.toLowerCase());
        submission.setStatus(SubmissionStatus.valueOf(result.getStatus()));
        submission.setExecutionTimeMs(result.getExecutionTimeMs());
        submission.setPassedTestCases(result.getPassedTestCases());
        submission.setTotalTestCases(result.getTotalTestCases());
        submission.setErrorMessage(result.getErrorMessage());
        
        Submission savedSubmission = submissionRepository.save(submission);

        // Post-execution operations
        if (submission.getStatus() == SubmissionStatus.ACCEPTED) {
            // 1. Spaced Repetition Scheduling
            revisionService.scheduleReminder(user, problem);
            
            // 2. Check if this is a submission for an active contest
            checkAndHandleContestSubmission(user, problem);

            // 3. Broadcast to global activity feed
            try {
                messagingTemplate.convertAndSend("/topic/activity", java.util.Map.of(
                    "username", user.getName(),
                    "problemTitle", problem.getTitle(),
                    "problemId", problem.getId(),
                    "difficulty", problem.getDifficulty().name(),
                    "category", problem.getCategory().name(),
                    "timestamp", java.time.LocalDateTime.now().toString()
                ));
            } catch (Exception e) {
                logger.error("Failed to broadcast global activity", e);
            }
        }

        return mapToDto(savedSubmission);
    }

    @Transactional(readOnly = true)
    public Page<SubmissionDto> getUserSubmissions(User user, Pageable pageable) {
        return submissionRepository.findByUserOrderBySubmittedAtDesc(user, pageable).map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public List<SubmissionDto> getProblemHistory(Long problemId, User user) {
        CodingProblem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new IllegalArgumentException("Problem not found"));
        return submissionRepository.findByUserAndProblemOrderBySubmittedAtDesc(user, problem)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private void checkAndHandleContestSubmission(User user, CodingProblem problem) {
        LocalDateTime now = LocalDateTime.now();
        List<Contest> activeContests = contestRepository.findActive(now);

        for (Contest contest : activeContests) {
            // Check if this problem belongs to this contest
            boolean isContestProblem = contest.getProblems().stream()
                    .anyMatch(p -> p.getId().equals(problem.getId()));

            if (isContestProblem) {
                // Check if user is a registered participant
                participantRepository.findByContestAndUser(contest, user).ifPresent(participant -> {
                    // Check if they already solved this problem in this contest (to prevent double scoring)
                    // We look at ACCEPTED submissions during the contest duration
                    List<Submission> previousSolves = submissionRepository.findByUserAndProblemOrderBySubmittedAtDesc(user, problem);
                    long contestSolves = previousSolves.stream()
                            .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                            .filter(s -> s.getSubmittedAt().isAfter(contest.getStartTime()) && s.getSubmittedAt().isBefore(contest.getEndTime()))
                            .count();

                    // If this is their first ACCEPTED submission during the contest
                    if (contestSolves <= 1) { // 1 because the current one is already saved
                        int scoreAddition = 100; // Default
                        if (problem.getDifficulty() == Difficulty.MEDIUM) scoreAddition = 200;
                        if (problem.getDifficulty() == Difficulty.HARD) scoreAddition = 300;

                        participant.setScore(participant.getScore() + scoreAddition);
                        participantRepository.save(participant);

                        // Recalculate ranks and broadcast
                        updateContestLeaderboard(contest);
                    }
                });
            }
        }
    }

    private void updateContestLeaderboard(Contest contest) {
        List<ContestParticipant> participants = participantRepository.findByContestOrderByScoreDesc(contest);
        
        // Update ranks in DB
        int rank = 1;
        for (ContestParticipant p : participants) {
            p.setRankPosition(rank++);
            participantRepository.save(p);
        }

        // Broadcast updated leaderboard over WebSockets
        try {
            messagingTemplate.convertAndSend(
                "/topic/contests/" + contest.getId() + "/leaderboard",
                participants.stream()
                        .map(p -> new LeaderboardEntry(p.getUser().getName(), p.getScore(), p.getRankPosition()))
                        .collect(Collectors.toList())
            );
        } catch (Exception e) {
            logger.error("Failed to broadcast contest leaderboard", e);
        }
    }

    public static class LeaderboardEntry {
        public String username;
        public int score;
        public int rank;

        public LeaderboardEntry(String username, int score, int rank) {
            this.username = username;
            this.score = score;
            this.rank = rank;
        }
    }

    public SubmissionDto mapToDto(Submission s) {
        return new SubmissionDto(
                s.getId(),
                s.getUser().getId(),
                s.getUser().getName(),
                s.getProblem().getId(),
                s.getProblem().getTitle(),
                s.getCode(),
                s.getLanguage(),
                s.getStatus().name(),
                s.getExecutionTimeMs(),
                s.getPassedTestCases(),
                s.getTotalTestCases(),
                s.getErrorMessage(),
                s.getSubmittedAt()
        );
    }
}
