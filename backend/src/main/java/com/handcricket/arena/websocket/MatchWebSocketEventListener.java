package com.handcricket.arena.websocket;

import com.handcricket.arena.config.WebSocketConfig;
import com.handcricket.arena.entity.Match;
import com.handcricket.arena.entity.MatchPlayer;
import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.MultiplayerGameManager;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;

import java.security.Principal;
import java.util.Map;

@Component
public class MatchWebSocketEventListener {

    private static final String ATTR_ROOM = "activeMatchRoomCode";
    private static final String ATTR_PLAYER = "activeMatchPlayerId";

    private final MatchRepository matchRepository;
    private final MultiplayerGameManager multiplayerGameManager;

    public MatchWebSocketEventListener(MatchRepository matchRepository, MultiplayerGameManager multiplayerGameManager) {
        this.matchRepository = matchRepository;
        this.multiplayerGameManager = multiplayerGameManager;
    }

    @EventListener
    public void onSubscribe(SessionSubscribeEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        String dest = accessor.getDestination();
        if (dest == null || !dest.startsWith("/topic/match/")) return;

        String roomCode = MatchService.normalizeRoomCode(dest.substring("/topic/match/".length()));
        Long userId = extractUserId(accessor.getUser());
        Map<String, Object> attrs = accessor.getSessionAttributes();
        String guestToken = attrs != null && attrs.get(WebSocketConfig.GUEST_TOKEN_ATTR) instanceof String s ? s : null;

        Match match = matchRepository.findByRoomCodeWithPlayers(roomCode).orElse(null);
        if (match == null) return;
        MatchPlayer player = multiplayerGameManager.resolvePlayer(match, userId, guestToken);
        if (player == null) return;

        if (attrs != null) {
            attrs.put(ATTR_ROOM, roomCode);
            attrs.put(ATTR_PLAYER, player.getId());
        }
        multiplayerGameManager.handlePlayerConnected(roomCode, player.getId(), accessor.getSessionId());
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Map<String, Object> attrs = accessor.getSessionAttributes();
        if (attrs == null) return;
        Object roomObj = attrs.get(ATTR_ROOM);
        Object playerObj = attrs.get(ATTR_PLAYER);
        if (roomObj instanceof String roomCode && playerObj instanceof Long matchPlayerId) {
            multiplayerGameManager.handlePlayerDisconnected(roomCode, matchPlayerId, accessor.getSessionId());
        }
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof Authentication auth && auth.getPrincipal() instanceof UserPrincipal up) {
            return up.getId();
        }
        return null;
    }
}
