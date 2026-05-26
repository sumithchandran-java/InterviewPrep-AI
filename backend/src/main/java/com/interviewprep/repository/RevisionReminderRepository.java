package com.interviewprep.repository;

import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.RevisionReminder;
import com.interviewprep.entity.RevisionReminderStatus;
import com.interviewprep.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface RevisionReminderRepository extends JpaRepository<RevisionReminder, Long> {
    List<RevisionReminder> findByUserAndStatusOrderByNextRevisionDateAsc(User user, RevisionReminderStatus status);
    
    List<RevisionReminder> findByUserAndNextRevisionDateBeforeAndStatus(User user, LocalDateTime dateTime, RevisionReminderStatus status);

    Optional<RevisionReminder> findByUserAndProblem(User user, CodingProblem problem);
}
