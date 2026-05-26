package com.interviewprep.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class WebSocketEventListener {

    private static final Logger logger = LoggerFactory.getLogger(WebSocketEventListener.class);
    private final SimpMessagingTemplate messagingTemplate;
    private final AtomicInteger onlineCount = new AtomicInteger(0);

    public WebSocketEventListener(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        int count = onlineCount.incrementAndGet();
        logger.info("New web socket connection. Current online count: {}", count);
        broadcastOnlineCount(count);
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        int count = onlineCount.decrementAndGet();
        if (count < 0) {
            onlineCount.set(0);
            count = 0;
        }
        logger.info("Web socket connection closed. Current online count: {}", count);
        broadcastOnlineCount(count);
    }

    @EventListener
    public void handleSubscriptionListener(SessionSubscribeEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        if ("/topic/online-count".equals(headerAccessor.getDestination())) {
            int current = onlineCount.get();
            logger.info("New subscription to online count. Sending current count: {}", current);
            broadcastOnlineCount(current);
        }
    }

    private void broadcastOnlineCount(int count) {
        try {
            messagingTemplate.convertAndSend("/topic/online-count", count);
        } catch (Exception e) {
            logger.error("Failed to broadcast online count", e);
        }
    }
}
