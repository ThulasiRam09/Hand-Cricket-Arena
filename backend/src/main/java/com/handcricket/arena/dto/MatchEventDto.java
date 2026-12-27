package com.handcricket.arena.dto;

import java.time.Instant;

public record MatchEventDto(
        Long id,
        int inningsNumber,
        Integer deliveryNumber,
        String eventType,
        Long actorPlayerId,
        String actorName,
        String title,
        String message,
        Long sequenceNumber,
        Instant createdAt
) {}
