package com.handcricket.arena.dto;

import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.game.MatchResultType;
import com.handcricket.arena.game.MatchStatus;

import java.time.Instant;

public record MatchSummaryDto(
        Long matchId,
        String roomCode,
        MatchMode matchMode,
        FormatType formatType,
        Integer oversLimit,
        Integer wicketsLimit,
        MatchStatus status,
        String opponentName,
        int userScore,
        int userWickets,
        String userOvers,
        int opponentScore,
        int opponentWickets,
        String opponentOvers,
        MatchResultType result,
        String resultSummary,
        Instant createdAt
) {
}
