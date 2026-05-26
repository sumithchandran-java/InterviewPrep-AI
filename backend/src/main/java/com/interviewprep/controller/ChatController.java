package com.interviewprep.controller;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
public class ChatController {

    private final Map<Long, List<Map<String, Object>>> chatHistory = new ConcurrentHashMap<>();

    @MessageMapping("/chat/{contestId}")
    @SendTo("/topic/contests/{contestId}/chat")
    public Map<String, Object> handleChatMessage(
            @DestinationVariable Long contestId,
            Map<String, String> messagePayload) {
        
        Map<String, Object> chatMsg = Map.of(
            "username", messagePayload.getOrDefault("username", "Anonymous"),
            "message", messagePayload.getOrDefault("message", ""),
            "timestamp", LocalDateTime.now().toString()
        );

        chatHistory.computeIfAbsent(contestId, k -> Collections.synchronizedList(new ArrayList<>()));
        List<Map<String, Object>> history = chatHistory.get(contestId);
        synchronized (history) {
            if (history.size() >= 50) {
                history.remove(0);
            }
            history.add(chatMsg);
        }

        return chatMsg;
    }

    @GetMapping("/api/contests/{contestId}/chat/history")
    public List<Map<String, Object>> getChatHistory(@PathVariable Long contestId) {
        return chatHistory.getOrDefault(contestId, List.of());
    }
}
