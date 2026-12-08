package com.handcricket.arena.websocket;

public enum WsMessageType {
    ROOM_UPDATE,
    PLAYER_JOINED,
    PLAYER_READY,
    MOVE_LOCKED,
    DELIVERY_RESOLVED,
    INNINGS_TRANSITION,
    MATCH_COMPLETED,
    EMOJI_REACTION,
    ERROR
}
