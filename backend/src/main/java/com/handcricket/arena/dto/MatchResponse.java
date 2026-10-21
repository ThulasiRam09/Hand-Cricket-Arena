package com.handcricket.arena.dto;

import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.game.MatchStatus;

import java.time.Instant;
import java.util.List;

public record MatchResponse(
        Long id,
        String roomCode,
        MatchMode matchMode,
        FormatType formatType,
        Integer oversLimit,
        Integer wicketsLimit,
        MatchStatus status,
        int currentInnings,
        String winnerName,
        String resultSummary,
        Instant createdAt,
        Instant startedAt,
        Instant completedAt,
        List<MatchPlayerDto> players,
        List<InningsDto> innings,
        String userBattingOrBowling, // "BATTING", "BOWLING", or "SPECTATOR"
        boolean canSubmitMove,
        boolean opponentMoveLocked,
        Integer targetRuns,
        Integer runsNeeded,
        Integer ballsRemaining
) {
}
