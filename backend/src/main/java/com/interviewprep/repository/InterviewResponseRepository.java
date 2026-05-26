package com.interviewprep.repository;

import com.interviewprep.entity.InterviewResponse;
import com.interviewprep.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface InterviewResponseRepository extends JpaRepository<InterviewResponse, Long> {
    List<InterviewResponse> findByUserOrderByCreatedAtDesc(User user);
}
