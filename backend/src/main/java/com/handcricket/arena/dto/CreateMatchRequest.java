package com.handcricket.arena.dto;

import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import jakarta.validation.constraints.NotNull;

public record CreateMatchRequest(
        @NotNull(message = "Match mode is required")
        MatchMode matchMode,

        @NotNull(message = "Format type is required")
        FormatType formatType,

        Integer oversLimit,
        Integer wicketsLimit,
        Boolean userBatsFirst,
        String computerStrategy
) {
}
