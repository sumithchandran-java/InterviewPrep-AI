package com.interviewprep.service;

import com.interviewprep.dto.AnswerSubmitRequest;
import com.interviewprep.dto.InterviewQuestionDto;
import com.interviewprep.dto.InterviewResponseDto;
import com.interviewprep.entity.*;
import com.interviewprep.repository.InterviewQuestionRepository;
import com.interviewprep.repository.InterviewResponseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class AiInterviewService {

    private final InterviewQuestionRepository questionRepository;
    private final InterviewResponseRepository responseRepository;
    private final AiAssistantService aiAssistantService;
    private final Random random = new Random();

    public AiInterviewService(InterviewQuestionRepository questionRepository,
                              InterviewResponseRepository responseRepository,
                              AiAssistantService aiAssistantService) {
        this.questionRepository = questionRepository;
        this.responseRepository = responseRepository;
        this.aiAssistantService = aiAssistantService;
    }

    @Transactional(readOnly = true)
    public InterviewQuestionDto getRandomQuestion(String category) {
        InterviewQuestionCategory cat = InterviewQuestionCategory.valueOf(category.toUpperCase());
        List<InterviewQuestion> questions = questionRepository.findByCategory(cat);
        
        if (questions.isEmpty()) {
            throw new IllegalArgumentException("No mock questions seeded for category: " + category);
        }
        
        InterviewQuestion question = questions.get(random.nextInt(questions.size()));
        return mapQuestionToDto(question);
    }

    @Transactional
    public InterviewResponseDto submitAnswer(AnswerSubmitRequest request, User user) {
        InterviewQuestion question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new IllegalArgumentException("Interview question not found with ID: " + request.getQuestionId()));

        // Call AI Assistant to evaluate response
        AiAssistantService.FeedbackResult feedback = aiAssistantService.evaluateAnswer(
                question.getCategory().name(),
                question.getTopic(),
                question.getQuestionText(),
                request.getUserAnswer(),
                question.getModelAnswer()
        );

        // Save response
        InterviewResponse response = new InterviewResponse();
        response.setUser(user);
        response.setQuestion(question);
        response.setUserAnswer(request.getUserAnswer());
        response.setAiFeedback(feedback.feedback);
        response.setScore(feedback.score);

        InterviewResponse saved = responseRepository.save(response);
        return mapResponseToDto(saved);
    }

    @Transactional(readOnly = true)
    public List<InterviewResponseDto> getUserInterviewHistory(User user) {
        return responseRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::mapResponseToDto)
                .collect(Collectors.toList());
    }

    public InterviewQuestionDto mapQuestionToDto(InterviewQuestion q) {
        return new InterviewQuestionDto(
                q.getId(),
                q.getCategory().name(),
                q.getTopic(),
                q.getQuestionText(),
                q.getModelAnswer(),
                q.getDifficulty().name()
        );
    }

    public InterviewResponseDto mapResponseToDto(InterviewResponse r) {
        return new InterviewResponseDto(
                r.getId(),
                r.getQuestion().getId(),
                r.getQuestion().getQuestionText(),
                r.getQuestion().getCategory().name(),
                r.getUserAnswer(),
                r.getAiFeedback(),
                r.getScore(),
                r.getQuestion().getModelAnswer(),
                r.getCreatedAt()
        );
    }
}
