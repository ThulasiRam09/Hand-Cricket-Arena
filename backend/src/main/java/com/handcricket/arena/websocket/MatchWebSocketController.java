package com.handcricket.arena.websocket;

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
            Principal principal
    ) {
        Long userId = extractUserId(principal);
        log.info("Received WebSocket move in room {} from userId {}: {}", roomCode, userId, request.number());
        multiplayerGameManager.submitMultiplayerMove(roomCode, userId, request);
    }

    @MessageMapping("/match/{roomCode}/start")
    public void handleStartMatch(
            @DestinationVariable String roomCode,
            Principal principal
    ) {
        Long userId = extractUserId(principal);
        MatchResponse matchResponse = matchService.getMatchByCode(roomCode, userId);
        MatchResponse updated = matchService.startMultiplayerMatch(matchResponse.id(), userId, true);
        multiplayerGameManager.broadcastRoomUpdate(roomCode, "Match started! Innings 1 is now LIVE!", updated);
    }

    @MessageMapping("/match/{roomCode}/emoji")
    public void handleEmoji(
            @DestinationVariable String roomCode,
            @Payload Map<String, String> payload,
            Principal principal
    ) {
        String emoji = payload.get("emoji");
        String sender = payload.getOrDefault("sender", "Player");
        log.info("Received emoji in room {} from {}: {}", roomCode, sender, emoji);
        multiplayerGameManager.broadcastEmojiReaction(roomCode, emoji, sender);
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof Authentication auth) {
            if (auth.getPrincipal() instanceof UserPrincipal userPrincipal) {
                return userPrincipal.getId();
            }
        }
        return null;
    }
}
