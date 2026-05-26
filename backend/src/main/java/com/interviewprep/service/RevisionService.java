package com.interviewprep.service;

import com.interviewprep.dto.RevisionReminderDto;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.RevisionReminder;
import com.interviewprep.entity.RevisionReminderStatus;
import com.interviewprep.entity.User;
import com.interviewprep.repository.RevisionReminderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class RevisionService {

    private final RevisionReminderRepository reminderRepository;
    private final NotificationService notificationService;

    public RevisionService(RevisionReminderRepository reminderRepository, NotificationService notificationService) {
        this.reminderRepository = reminderRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public void scheduleReminder(User user, CodingProblem problem) {
        Optional<RevisionReminder> existingOpt = reminderRepository.findByUserAndProblem(user, problem);
        
        if (existingOpt.isEmpty()) {
            // First time solving - schedule revision for 1 day later
            RevisionReminder reminder = new RevisionReminder();
            reminder.setUser(user);
            reminder.setProblem(problem);
            reminder.setNextRevisionDate(LocalDateTime.now().plusDays(1));
            reminder.setStatus(RevisionReminderStatus.PENDING);
            reminderRepository.save(reminder);
            
            notificationService.createNotification(user, 
                "New revision scheduled: '" + problem.getTitle() + "' has been added to your spaced revision schedule.", 
                "REVISION");
        } else {
            RevisionReminder existing = existingOpt.get();
            if (existing.getStatus() == RevisionReminderStatus.COMPLETED) {
                // Previously revised, schedule next stage (e.g. 7 days from now)
                existing.setStatus(RevisionReminderStatus.PENDING);
                
                long daysSinceLast = 1;
                if (existing.getLastRevisedAt() != null) {
                    daysSinceLast = ChronoUnit.DAYS.between(existing.getLastRevisedAt(), LocalDateTime.now());
                }
                
                // Double the intervals: 1 -> 3 -> 7 -> 14 -> 30
                long nextInterval = 3;
                if (daysSinceLast >= 14) {
                    nextInterval = 30;
                } else if (daysSinceLast >= 7) {
                    nextInterval = 14;
                } else if (daysSinceLast >= 3) {
                    nextInterval = 7;
                }
                
                existing.setNextRevisionDate(LocalDateTime.now().plusDays(nextInterval));
                reminderRepository.save(existing);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<RevisionReminderDto> getPendingReminders(User user) {
        return reminderRepository.findByUserAndStatusOrderByNextRevisionDateAsc(user, RevisionReminderStatus.PENDING)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public RevisionReminderDto completeRevision(Long reminderId, User user) {
        RevisionReminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new IllegalArgumentException("Revision reminder not found"));
        
        if (!reminder.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized to complete this revision");
        }

        reminder.setStatus(RevisionReminderStatus.COMPLETED);
        reminder.setLastRevisedAt(LocalDateTime.now());
        
        // Auto-schedule the next interval (e.g., plus 3 days)
        RevisionReminder nextReminder = reminderRepository.save(reminder);
        
        // Re-schedule stage
        scheduleReminder(user, reminder.getProblem());
        
        return mapToDto(nextReminder);
    }

    public RevisionReminderDto mapToDto(RevisionReminder r) {
        return new RevisionReminderDto(
                r.getId(),
                r.getProblem().getId(),
                r.getProblem().getTitle(),
                r.getProblem().getDifficulty().name(),
                r.getProblem().getCategory().name(),
                r.getNextRevisionDate(),
                r.getStatus().name(),
                r.getLastRevisedAt()
        );
    }
}
