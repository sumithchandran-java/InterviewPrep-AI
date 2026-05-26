package com.interviewprep.repository;

import com.interviewprep.entity.Category;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.Submission;
import com.interviewprep.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    Page<Submission> findByUserOrderBySubmittedAtDesc(User user, Pageable pageable);
    
    List<Submission> findByUserOrderBySubmittedAtDesc(User user);

    List<Submission> findByUserAndProblemOrderBySubmittedAtDesc(User user, CodingProblem problem);

    @Query("SELECT s FROM Submission s WHERE s.user = :user AND s.problem.category = :category ORDER BY s.submittedAt DESC")
    List<Submission> findByUserAndCategory(@Param("user") User user, @Param("category") Category category);
}
