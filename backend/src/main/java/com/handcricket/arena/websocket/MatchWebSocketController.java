package com.handcricket.arena.websocket;

import com.handcricket.arena.config.WebSocketConfig;
import com.handcricket.arena.dto.MatchResponse;
import com.handcricket.arena.dto.MoveRequest;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.MultiplayerGameManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Controller
public class MatchWebSocketController {

    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketController.class);

    private final MultiplayerGameManager multiplayerGameManager;
    private final MatchService matchService;

    public MatchWebSocketController(MultiplayerGameManager multiplayerGameManager, MatchService matchService) {
        this.multiplayerGameManager = multiplayerGameManager;
        this.matchService = matchService;
    }

    @MessageMapping("/match/{roomCode}/move")
    public void handleMove(
            @DestinationVariable String roomCode,
            @Payload MoveRequest request,
            Principal principal,
            SimpMessageHeaderAccessor headerAccessor
    ) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Long userId = extractUserId(principal);
        String guestToken = extractGuestToken(userId, request.guestToken(), headerAccessor);
        log.info("Received WebSocket move in room {} from userId={} guest={}: {}",
                normalizedCode, userId, guestToken != null, request.number());
        try {
            multiplayerGameManager.submitMultiplayerMove(normalizedCode, userId, guestToken, request);
        } catch (Exception ex) {
            log.warn("WebSocket move rejected in room {}: {}", normalizedCode, ex.getMessage());
            multiplayerGameManager.broadcastError(normalizedCode, ex.getMessage(), null);
        }
    }

    @MessageMapping("/match/{roomCode}/start")
    public void handleStartMatch(
            @DestinationVariable String roomCode,
            @Payload(required = false) Map<String, Object> payload,
            Principal principal,
            SimpMessageHeaderAccessor headerAccessor
    ) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Long userId = extractUserId(principal);
        String guestToken = extractGuestToken(userId, null, headerAccessor);
        boolean hostBatsFirst = true;
        if (payload != null && payload.get("hostBatsFirst") instanceof Boolean b) {
            hostBatsFirst = b;
        }
        try {
            MatchResponse matchResponse = matchService.getMatchByCode(normalizedCode, userId, guestToken);
            MatchResponse updated = matchService.startMultiplayerMatch(matchResponse.id(), userId, guestToken, hostBatsFirst);
            MatchResponse broadcast = matchService.getMatchByCode(normalizedCode, null, null);
            multiplayerGameManager.broadcastRoomUpdate(normalizedCode, "Match started! Innings 1 is now LIVE!", broadcast);
        } catch (Exception ex) {
            log.warn("WebSocket start failed in room {}: {}", normalizedCode, ex.getMessage());
            multiplayerGameManager.broadcastError(normalizedCode, ex.getMessage(), null);
        }
    }

    @MessageMapping("/match/{roomCode}/emoji")
    public void handleEmoji(
            @DestinationVariable String roomCode,
            @Payload Map<String, String> payload,
            Principal principal
    ) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        String emoji = payload.get("emoji");
        String sender = payload.getOrDefault("sender", "Player");
        log.info("Received emoji in room {} from {}: {}", normalizedCode, sender, emoji);
        multiplayerGameManager.broadcastEmojiReaction(normalizedCode, emoji, sender);
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof Authentication auth) {
            if (auth.getPrincipal() instanceof UserPrincipal userPrincipal) {
                return userPrincipal.getId();
            }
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
            if (attr instanceof String s && !s.isBlank()) {
                return s.trim();
            }
        }
        return null;
    }
}
