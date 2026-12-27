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
        String computerStrategy,
        String playerName,
        String guestToken,
        Integer inningsCount,
        String aiDifficulty,
        Boolean voiceChatEnabled
) {
    public CreateMatchRequest(
            MatchMode matchMode,
            FormatType formatType,
            Integer oversLimit,
            Integer wicketsLimit,
            Boolean userBatsFirst,
            String computerStrategy
    ) {
        this(matchMode, formatType, oversLimit, wicketsLimit, userBatsFirst, computerStrategy, null, null, 2, null, true);
    }

    public CreateMatchRequest(
            MatchMode matchMode,
            FormatType formatType,
            Integer oversLimit,
            Integer wicketsLimit,
            Boolean userBatsFirst,
            String computerStrategy,
            String playerName,
            String guestToken
    ) {
        this(matchMode, formatType, oversLimit, wicketsLimit, userBatsFirst, computerStrategy, playerName, guestToken, 2, null, true);
    }
}
