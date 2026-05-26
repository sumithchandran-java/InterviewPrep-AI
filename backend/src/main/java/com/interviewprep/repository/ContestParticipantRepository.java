package com.interviewprep.repository;

import com.interviewprep.entity.Contest;
import com.interviewprep.entity.ContestParticipant;
import com.interviewprep.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ContestParticipantRepository extends JpaRepository<ContestParticipant, Long> {
    Optional<ContestParticipant> findByContestAndUser(Contest contest, User user);
    
    List<ContestParticipant> findByContestOrderByScoreDesc(Contest contest);

    List<ContestParticipant> findByContestIdOrderByScoreDesc(Long contestId);

    List<ContestParticipant> findByUser(User user);
}
