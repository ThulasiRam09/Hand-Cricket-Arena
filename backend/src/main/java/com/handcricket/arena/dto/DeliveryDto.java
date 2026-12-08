package com.handcricket.arena.dto;

import java.time.Instant;

public record DeliveryDto(
        int deliveryNumber,
        int batterNumber,
        int opponentNumber,
        int runsScored,
        boolean isWicket,
        String commentary,
        Instant createdAt
) {
}
