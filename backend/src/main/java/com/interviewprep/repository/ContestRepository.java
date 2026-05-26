package com.interviewprep.repository;

import com.interviewprep.entity.Contest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ContestRepository extends JpaRepository<Contest, Long> {
    
    @Query("SELECT c FROM Contest c WHERE c.endTime > :now ORDER BY c.startTime ASC")
    List<Contest> findActiveAndUpcoming(@Param("now") LocalDateTime now);

    @Query("SELECT c FROM Contest c WHERE c.startTime <= :now AND c.endTime >= :now")
    List<Contest> findActive(@Param("now") LocalDateTime now);
}
