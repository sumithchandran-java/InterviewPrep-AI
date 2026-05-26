package com.interviewprep.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InterviewResponseDto {
    private Long id;
    private Long questionId;
    private String questionText;
    private String category;
    private String userAnswer;
    private String aiFeedback;
    private Integer score;
    private String modelAnswer;
    private LocalDateTime createdAt;
}
