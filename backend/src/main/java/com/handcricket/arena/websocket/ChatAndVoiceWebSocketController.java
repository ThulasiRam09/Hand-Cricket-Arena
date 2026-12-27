package com.handcricket.arena.websocket;

import com.handcricket.arena.config.WebSocketConfig;
import com.handcricket.arena.entity.Match;
import com.handcricket.arena.entity.MatchPlayer;
import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.ChatService;
import com.handcricket.arena.service.MatchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Controller
public class ChatAndVoiceWebSocketController {

    private static final Logger log = LoggerFactory.getLogger(ChatAndVoiceWebSocketController.class);

    private final ChatService chatService;
    private final MatchRepository matchRepository;
    private final MatchService matchService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatAndVoiceWebSocketController(
            ChatService chatService,
            MatchRepository matchRepository,
            MatchService matchService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.chatService = chatService;
        this.matchRepository = matchRepository;
        this.matchService = matchService;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/chat/{roomCode}")
    public void handleChatMessage(
            @DestinationVariable String roomCode,
            @Payload Map<String, String> payload,
            Principal principal,
            SimpMessageHeaderAccessor headerAccessor
    ) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Long userId = extractUserId(principal);
        String guestToken = extractGuestToken(userId, payload != null ? payload.get("guestToken") : null, headerAccessor);
        String content = payload != null ? payload.get("content") : "";

        try {
            chatService.sendUserMessage(normalizedCode, userId, guestToken, content);
        } catch (Exception ex) {
            log.warn("Chat message rejected in room {}: {}", normalizedCode, ex.getMessage());
            messagingTemplate.convertAndSend("/topic/chat/" + normalizedCode, Map.of(
                    "error", ex.getMessage(),
                    "messageType", "ERROR",
                    "roomCode", normalizedCode,
                    "createdAt", Instant.now().toString()
            ));
        }
    }

    /**
     * Relays WebRTC signaling messages (offer, answer, ice-candidate, join, leave, mute-state)
     * strictly between authorized room participants. Never carries audio bytes.
     */
    @MessageMapping("/voice/{roomCode}/signal")
    public void handleVoiceSignal(
            @DestinationVariable String roomCode,
            @Payload Map<String, Object> payload,
            Principal principal,
            SimpMessageHeaderAccessor headerAccessor
    ) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Long userId = extractUserId(principal);
        String guestTokenFromPayload = payload != null && payload.get("guestToken") instanceof String s ? s : null;
        String guestToken = extractGuestToken(userId, guestTokenFromPayload, headerAccessor);

        Match match = matchRepository.findByRoomCodeWithPlayers(normalizedCode).orElse(null);
        if (match == null) return;

        MatchPlayer sender = matchService.findMatchPlayer(match, userId, guestToken);
        if (sender == null) {
            log.warn("Unauthorized voice signal attempt in room {} by userId={}", normalizedCode, userId);
            return;
        }

        Map<String, Object> outbound = new LinkedHashMap<>();
        outbound.put("type", payload != null ? payload.get("type") : "unknown");
        outbound.put("roomCode", normalizedCode);
        outbound.put("senderPlayerId", sender.getId());
        outbound.put("senderName", sender.getPlayerName());
        if (payload != null) {
            if (payload.containsKey("targetPlayerId")) outbound.put("targetPlayerId", payload.get("targetPlayerId"));
            if (payload.containsKey("sdp")) outbound.put("sdp", payload.get("sdp"));
            if (payload.containsKey("candidate")) outbound.put("candidate", payload.get("candidate"));
            if (payload.containsKey("muted")) outbound.put("muted", payload.get("muted"));
            if (payload.containsKey("speaking")) outbound.put("speaking", payload.get("speaking"));
        }
        outbound.put("timestamp", Instant.now().toString());

        messagingTemplate.convertAndSend("/topic/voice/" + normalizedCode, outbound);
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof Authentication auth && auth.getPrincipal() instanceof UserPrincipal up) {
            return up.getId();
        }
        return null;
    }

    private String extractGuestToken(Long userId, String payloadGuestToken, SimpMessageHeaderAccessor headerAccessor) {
        if (userId != null) return null;
        if (payloadGuestToken != null && !payloadGuestToken.isBlank()) {
            return payloadGuestToken.trim();
        }
        if (headerAccessor != null && headerAccessor.getSessionAttributes() != null) {
            Object attr = headerAccessor.getSessionAttributes().get(WebSocketConfig.GUEST_TOKEN_ATTR);
            if (attr instanceof String s && !s.isBlank()) return s.trim();
        }
        return null;
    }
}
