package com.handcricket.arena.dto;

import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.game.MatchStatus;

import java.time.Instant;
import java.util.List;

public record ScorecardResponse(
        Long matchId,
        String roomCode,
        MatchMode matchMode,
        FormatType formatType,
        Integer oversLimit,
        Integer wicketsLimit,
        int inningsCount,
        String aiDifficulty,
        MatchStatus status,
        String winnerName,
        String resultSummary,
        String victoryType,
        Instant startedAt,
        Instant completedAt,
        List<MatchPlayerDto> players,
        List<InningsDto> innings,
        List<MilestoneDto> milestones
) {
}
