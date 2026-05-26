package com.interviewprep.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
public class AiAssistantService {

    private static final Logger logger = LoggerFactory.getLogger(AiAssistantService.class);
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    @Value("${ai.gemini.api-key:}")
    private String apiKey;

    public AiAssistantService() {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    public static class FeedbackResult {
        public int score;
        public String feedback;
    }

    public FeedbackResult evaluateAnswer(String category, String topic, String questionText, String userAnswer, String modelAnswer) {
        FeedbackResult result = new FeedbackResult();
        
        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return evaluateWithGemini(category, topic, questionText, userAnswer, modelAnswer);
            } catch (Exception e) {
                logger.error("Gemini API call failed, falling back to mock evaluator", e);
            }
        }
        
        // Fallback Mock Evaluator
        return evaluateWithMock(category, topic, questionText, userAnswer, modelAnswer);
    }

    private FeedbackResult evaluateWithGemini(String category, String topic, String questionText, String userAnswer, String modelAnswer) throws Exception {
        String prompt = String.format(
            "You are an expert technical interviewer. Evaluate the candidate's answer for the following question on %s (%s).\n\n" +
            "Question: %s\n" +
            "Expected Core Concepts: %s\n" +
            "Candidate Answer: %s\n\n" +
            "Please grade the candidate answer from 0 to 100.\n" +
            "Respond ONLY in the following JSON format:\n" +
            "{\n" +
            "  \"score\": 85,\n" +
            "  \"feedback\": \"Your detailed feedback highlighting strengths, weaknesses, and what was missed. Keep it constructive.\"\n" +
            "}",
            category, topic, questionText, modelAnswer, userAnswer
        );

        String requestBody = objectMapper.writeValueAsString(Map.of(
            "contents", List.of(Map.of(
                "parts", List.of(Map.of(
                    "text", prompt
                ))
            ))
        ));

        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + apiKey;

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .timeout(Duration.ofSeconds(15))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() == 200) {
            JsonNode root = objectMapper.readTree(response.body());
            String responseText = root.path("candidates")
                    .path(0)
                    .path("content")
                    .path("parts")
                    .path(0)
                    .path("text")
                    .asText();

            // Try to extract JSON from response block
            String jsonText = responseText;
            if (responseText.contains("```json")) {
                jsonText = responseText.substring(responseText.indexOf("```json") + 7);
                jsonText = jsonText.substring(0, jsonText.indexOf("```"));
            } else if (responseText.contains("```")) {
                jsonText = responseText.substring(responseText.indexOf("```") + 3);
                jsonText = jsonText.substring(0, jsonText.indexOf("```"));
            }
            
            JsonNode jsonNode = objectMapper.readTree(jsonText.trim());
            FeedbackResult res = new FeedbackResult();
            res.score = jsonNode.path("score").asInt(70);
            res.feedback = jsonNode.path("feedback").asText("Detailed evaluation processed.");
            return res;
        } else {
            throw new RuntimeException("Gemini API returned code " + response.statusCode() + ": " + response.body());
        }
    }

    private FeedbackResult evaluateWithMock(String category, String topic, String questionText, String userAnswer, String modelAnswer) {
        FeedbackResult result = new FeedbackResult();
        String lowerAnswer = userAnswer.toLowerCase();
        
        // Define some keywords mapping for different topics
        Set<String> keywords = new HashSet<>();
        keywords.addAll(Arrays.asList("class", "object", "interface", "method", "variable", "system", "memory", "function", "data", "database", "query"));
        
        if (category.equals("JAVA") || category.equals("OOP")) {
            keywords.addAll(Arrays.asList("polymorphism", "inheritance", "encapsulation", "abstraction", "overriding", "overloading", "jvm", "garbage", "heap", "stack", "exception", "thread", "collection"));
        } else if (category.equals("DBMS")) {
            keywords.addAll(Arrays.asList("index", "transaction", "acid", "normalization", "sql", "key", "join", "foreign", "primary", "lock", "nosql", "query"));
        } else if (category.equals("OS")) {
            keywords.addAll(Arrays.asList("process", "thread", "scheduling", "deadlock", "memory", "paging", "virtual", "semaphore", "mutex", "kernel", "interrupt"));
        } else if (category.equals("NETWORKS")) {
            keywords.addAll(Arrays.asList("tcp", "ip", "udp", "http", "dns", "layer", "protocol", "router", "switch", "port", "packet", "socket", "handshake"));
        }

        // Count matched keywords
        long matched = keywords.stream()
                .filter(word -> lowerAnswer.contains(word))
                .count();

        int score;
        String feedback;

        if (userAnswer.trim().length() < 15) {
            score = 15;
            feedback = "The answer is too brief to evaluate. Please provide a more detailed explanation of the concept, citing definitions, examples, and technical mechanisms.";
        } else {
            // Compute score based on matching keywords and length
            score = 40 + (int) (matched * 6);
            if (userAnswer.length() > 200) {
                score += 10;
            }
            score = Math.min(100, Math.max(20, score));

            StringBuilder fb = new StringBuilder();
            fb.append("### Evaluation Summary (Simulated AI Engine)\n");
            fb.append("Your response shows a **").append(score >= 80 ? "Strong" : score >= 60 ? "Moderate" : "Basic").append("** understanding of ").append(topic).append(".\n\n");
            
            fb.append("#### Strengths:\n");
            if (matched > 3) {
                fb.append("- Used key technical terms in context (e.g., ");
                int count = 0;
                for (String word : keywords) {
                    if (lowerAnswer.contains(word)) {
                        fb.append("`").append(word).append("`, ");
                        count++;
                        if (count >= 4) break;
                    }
                }
                fb.append(" etc.).\n");
                fb.append("- Provided reasonable structure and context to the answer.\n");
            } else {
                fb.append("- You correctly stated the core theme of the question.\n");
            }

            fb.append("\n#### Areas for Improvement:\n");
            fb.append("- Expand on architectural and runtime execution details.\n");
            if (!lowerAnswer.contains("example") && !lowerAnswer.contains("instance")) {
                fb.append("- Adding concrete scenarios or coding examples would strengthen your explanation.\n");
            }
            fb.append("- Ensure you explicitly address performance trade-offs (e.g. time and space complexity, resource locking, packet overhead).\n\n");

            fb.append("#### Model Reference:\n");
            fb.append(modelAnswer);

            feedback = fb.toString();
        }

        result.score = score;
        result.feedback = feedback;
        return result;
    }
}
