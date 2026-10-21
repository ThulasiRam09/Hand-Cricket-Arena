package com.handcricket.arena.websocket;

import com.handcricket.arena.dto.DeliveryDto;
import com.handcricket.arena.dto.MatchResponse;

import java.time.Instant;

public record WsGameEvent(
        WsMessageType type,
        String roomCode,
        String message,
        DeliveryDto delivery,
        MatchResponse matchState,
        Instant timestamp
) {
    public static WsGameEvent roomUpdate(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.ROOM_UPDATE, roomCode, message, null, matchState, Instant.now());
    }

    public static WsGameEvent moveLocked(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.MOVE_LOCKED, roomCode, message, null, matchState, Instant.now());
    }

    public static WsGameEvent deliveryResolved(String roomCode, String message, DeliveryDto delivery, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.DELIVERY_RESOLVED, roomCode, message, delivery, matchState, Instant.now());
    }

    public static WsGameEvent inningsTransition(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.INNINGS_TRANSITION, roomCode, message, null, matchState, Instant.now());
    }

    public static WsGameEvent matchCompleted(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.MATCH_COMPLETED, roomCode, message, null, matchState, Instant.now());
    }

    public static WsGameEvent error(String roomCode, String message) {
        return new WsGameEvent(WsMessageType.ERROR, roomCode, message, null, null, Instant.now());
    }
}
