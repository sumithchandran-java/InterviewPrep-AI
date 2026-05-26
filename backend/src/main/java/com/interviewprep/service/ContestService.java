package com.interviewprep.service;

import com.interviewprep.dto.ContestDto;
import com.interviewprep.dto.ProblemDto;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.Contest;
import com.interviewprep.entity.ContestParticipant;
import com.interviewprep.entity.User;
import com.interviewprep.repository.CodingProblemRepository;
import com.interviewprep.repository.ContestParticipantRepository;
import com.interviewprep.repository.ContestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ContestService {

    private final ContestRepository contestRepository;
    private final ContestParticipantRepository participantRepository;
    private final CodingProblemRepository problemRepository;
    private final CodingProblemService problemService;
    private final NotificationService notificationService;

    public ContestService(ContestRepository contestRepository,
                          ContestParticipantRepository participantRepository,
                          CodingProblemRepository problemRepository,
                          CodingProblemService problemService,
                          NotificationService notificationService) {
        this.contestRepository = contestRepository;
        this.participantRepository = participantRepository;
        this.problemRepository = problemRepository;
        this.problemService = problemService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ContestDto createContest(ContestDto dto, List<Long> problemIds) {
        Contest contest = new Contest();
        contest.setTitle(dto.getTitle());
        contest.setDescription(dto.getDescription());
        contest.setStartTime(dto.getStartTime());
        contest.setEndTime(dto.getEndTime());
        contest.setDurationMinutes(dto.getDurationMinutes());

        List<CodingProblem> problems = problemRepository.findAllById(problemIds);
        contest.setProblems(problems);

        Contest saved = contestRepository.save(contest);
        
        // Notify all users about new contest
        // For simple demo, we can notify active users, or notify when a user logs in. We can also add a system-wide log.
        return mapToDto(saved, null);
    }

    @Transactional(readOnly = true)
    public List<ContestDto> getContests(User user) {
        return contestRepository.findAll().stream()
                .map(c -> mapToDto(c, user))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ContestDto getContestDetails(Long id, User user) {
        Contest contest = contestRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Contest not found with ID: " + id));
        return mapToDto(contest, user);
    }

    @Transactional
    public void registerUser(Long contestId, User user) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new IllegalArgumentException("Contest not found with ID: " + contestId));

        if (LocalDateTime.now().isAfter(contest.getEndTime())) {
            throw new IllegalArgumentException("Contest has already ended");
        }

        Optional<ContestParticipant> existing = participantRepository.findByContestAndUser(contest, user);
        if (existing.isPresent()) {
            throw new IllegalArgumentException("User is already registered for this contest");
        }

        ContestParticipant participant = new ContestParticipant();
        participant.setContest(contest);
        participant.setUser(user);
        participant.setScore(0);
        
        // Count total participants to set initial rank position
        List<ContestParticipant> list = participantRepository.findByContestOrderByScoreDesc(contest);
        participant.setRankPosition(list.size() + 1);

        participantRepository.save(participant);
        
        // Push notification
        notificationService.createNotification(user, 
            "Successfully registered for contest: '" + contest.getTitle() + "'. Good luck!", 
            "CONTEST");
    }

    @Transactional(readOnly = true)
    public List<SubmissionService.LeaderboardEntry> getLeaderboard(Long contestId) {
        return participantRepository.findByContestIdOrderByScoreDesc(contestId)
                .stream()
                .map(p -> new SubmissionService.LeaderboardEntry(p.getUser().getName(), p.getScore(), p.getRankPosition() == null ? 0 : p.getRankPosition()))
                .collect(Collectors.toList());
    }

    public ContestDto mapToDto(Contest c, User currentUser) {
        List<ProblemDto> problems = c.getProblems().stream()
                .map(problemService::mapToDto)
                .collect(Collectors.toList());

        List<ContestParticipant> participants = participantRepository.findByContestOrderByScoreDesc(c);

        Boolean isRegistered = false;
        if (currentUser != null) {
            isRegistered = participantRepository.findByContestAndUser(c, currentUser).isPresent();
        }

        return new ContestDto(
                c.getId(),
                c.getTitle(),
                c.getDescription(),
                c.getStartTime(),
                c.getEndTime(),
                c.getDurationMinutes(),
                problems,
                participants.size(),
                isRegistered
        );
    }
}
