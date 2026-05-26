package com.interviewprep.service;

import com.interviewprep.dto.ProblemDto;
import com.interviewprep.entity.Category;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.Difficulty;
import com.interviewprep.repository.CodingProblemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class CodingProblemServiceTest {

    @Mock
    private CodingProblemRepository problemRepository;

    @InjectMocks
    private CodingProblemService problemService;

    private CodingProblem sampleProblem;

    @BeforeEach
    void setUp() {
        sampleProblem = new CodingProblem();
        sampleProblem.setId(1L);
        sampleProblem.setTitle("Two Sum");
        sampleProblem.setDescription("Solve it");
        sampleProblem.setDifficulty(Difficulty.EASY);
        sampleProblem.setCategory(Category.ARRAYS);
        sampleProblem.setTags("hash-table");
        sampleProblem.setDefaultCodeJava("public class Solution {}");
        sampleProblem.setTestCases("[{}]");
        sampleProblem.setTestRunnerJava("public class Main {}");
        sampleProblem.setCompanies("Google");
    }

    @Test
    void getProblemById_Success() {
        when(problemRepository.findById(1L)).thenReturn(Optional.of(sampleProblem));

        ProblemDto result = problemService.getProblemById(1L);

        assertNotNull(result);
        assertEquals("Two Sum", result.getTitle());
        assertEquals("EASY", result.getDifficulty());
        assertEquals("ARRAYS", result.getCategory());
        verify(problemRepository, times(1)).findById(1L);
    }

    @Test
    void getProblemById_NotFound_ThrowsException() {
        when(problemRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> problemService.getProblemById(99L));
    }
}
