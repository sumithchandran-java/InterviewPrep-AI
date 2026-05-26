package com.interviewprep.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RevisionReminderDto {
    private Long id;
    private Long problemId;
    private String problemTitle;
    private String problemDifficulty;
    private String problemCategory;
    private LocalDateTime nextRevisionDate;
    private String status;
    private LocalDateTime lastRevisedAt;
}
