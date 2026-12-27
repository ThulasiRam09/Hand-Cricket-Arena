package com.handcricket.arena.websocket;

import com.handcricket.arena.dto.DeliveryDto;
import com.handcricket.arena.dto.MatchResponse;
import com.handcricket.arena.dto.MilestoneDto;
import com.handcricket.arena.dto.OverSummaryDto;

import java.time.Instant;
import java.util.Map;

public record WsGameEvent(
        WsMessageType type,
        String roomCode,
        String message,
        DeliveryDto delivery,
        MatchResponse matchState,
        String emoji,
        String sender,
        Long actorPlayerId,
        Instant timestamp,
        Long sequenceNumber,
        OverSummaryDto overSummary,
        MilestoneDto milestone,
        Map<String, Object> extra
) {
    public static WsGameEvent roomUpdate(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.ROOM_UPDATE, roomCode, message, null, matchState, null, null, null, Instant.now(),
                matchState != null ? matchState.eventSequence() : null, null, null, null);
    }

    public static WsGameEvent tossResult(String roomCode, String message, MatchResponse matchState, Long winnerPlayerId) {
        return new WsGameEvent(WsMessageType.TOSS_RESULT, roomCode, message, null, matchState, null, null, winnerPlayerId, Instant.now(),
                matchState != null ? matchState.eventSequence() : null, null, null, null);
    }

    public static WsGameEvent moveLocked(String roomCode, String message, MatchResponse matchState, Long actorPlayerId) {
        return new WsGameEvent(WsMessageType.MOVE_LOCKED, roomCode, message, null, matchState, null, null, actorPlayerId, Instant.now(),
                matchState != null ? matchState.eventSequence() : null, null, null, null);
    }

    public static WsGameEvent moveLocked(String roomCode, String message, MatchResponse matchState) {
        return moveLocked(roomCode, message, matchState, null);
    }

    public static WsGameEvent deliveryResolved(String roomCode, String message, DeliveryDto delivery, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.DELIVERY_RESOLVED, roomCode, message, delivery, matchState, null, null, null, Instant.now(),
                matchState != null ? matchState.eventSequence() : null,
                matchState != null ? matchState.completedOver() : null,
                matchState != null ? matchState.latestMilestone() : null,
                null);
    }

    public static WsGameEvent inningsTransition(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.INNINGS_TRANSITION, roomCode, message, null, matchState, null, null, null, Instant.now(),
                matchState != null ? matchState.eventSequence() : null,
                matchState != null ? matchState.completedOver() : null,
                matchState != null ? matchState.latestMilestone() : null,
                null);
    }

    public static WsGameEvent matchCompleted(String roomCode, String message, MatchResponse matchState) {
        return new WsGameEvent(WsMessageType.MATCH_COMPLETED, roomCode, message, null, matchState, null, null, null, Instant.now(),
                matchState != null ? matchState.eventSequence() : null,
                matchState != null ? matchState.completedOver() : null,
                matchState != null ? matchState.latestMilestone() : null,
                null);
    }

    public static WsGameEvent playerConnection(String roomCode, Long matchPlayerId, String playerName, boolean connected, int graceSeconds) {
        String msg = connected
                ? playerName + " reconnected to the match!"
                : playerName + " disconnected — " + graceSeconds + "s grace period to reconnect.";
        return new WsGameEvent(WsMessageType.PLAYER_CONNECTION, roomCode, msg, null, null, null, playerName, matchPlayerId, Instant.now(),
                null, null, null, Map.of("connected", connected, "graceSeconds", graceSeconds));
    }

    public static WsGameEvent rematchEvent(WsMessageType type, String roomCode, String message, Long actorPlayerId, Map<String, Object> extra) {
        return new WsGameEvent(type, roomCode, message, null, null, null, null, actorPlayerId, Instant.now(), null, null, null, extra);
    }

    public static WsGameEvent emojiReaction(String roomCode, String emoji, String sender) {
        String msg = (sender != null ? sender : "Player") + " reacted with " + emoji;
        return new WsGameEvent(WsMessageType.EMOJI_REACTION, roomCode, msg, null, null, emoji, sender, null, Instant.now(), null, null, null, null);
    }

    public static WsGameEvent error(String roomCode, String message, Long actorPlayerId) {
        return new WsGameEvent(WsMessageType.ERROR, roomCode, message, null, null, null, null, actorPlayerId, Instant.now(), null, null, null, null);
    }

    public static WsGameEvent error(String roomCode, String message) {
        return error(roomCode, message, null);
    }

    public WsGameEvent withSequenceAndDetails(Long seq, DeliveryDto del, OverSummaryDto over, MilestoneDto ms) {
        return new WsGameEvent(type, roomCode, message, del != null ? del : delivery, matchState, emoji, sender, actorPlayerId,
                timestamp, seq != null ? seq : sequenceNumber, over != null ? over : overSummary, ms != null ? ms : milestone, extra);
    }
}
