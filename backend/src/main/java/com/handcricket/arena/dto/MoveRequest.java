package com.handcricket.arena.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record MoveRequest(
        @NotNull(message = "Number selection is required")
        @Min(value = 1, message = "Selected number must be at least 1")
        @Max(value = 10, message = "Selected number cannot be greater than 10")
        Integer number,

        Integer clientDeliveryIndex,
        String guestToken
) {
    public MoveRequest(Integer number, Integer clientDeliveryIndex) {
        this(number, clientDeliveryIndex, null);
    }
}
