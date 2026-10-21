package com.handcricket.arena.dto;

public record MoveResponse(
        Long matchId,
        int currentInnings,
        int deliveryNumber,
        int batterNumber,
        int opponentNumber,
        int runsScored,
        boolean isWicket,
        String commentary,
        String oversNotation,
        int totalRuns,
        int wicketsLost,
        boolean inningsCompleted,
        boolean matchCompleted,
        String resultSummary,
        MatchResponse matchState
) {
}
