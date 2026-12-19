package com.handcricket.arena.dto;

import jakarta.validation.constraints.NotBlank;

public record JoinMatchRequest(
        @NotBlank(message = "Room code is required")
        String roomCode,
        String playerName,
        String guestToken
) {
    public JoinMatchRequest(String roomCode) {
        this(roomCode, null, null);
    }
}
