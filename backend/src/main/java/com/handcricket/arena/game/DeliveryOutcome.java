package com.handcricket.arena.game;

public record DeliveryOutcome(
        int deliveryNumber,
        int batterNumber,
        int opponentNumber,
        int runsScored,
        boolean isWicket,
        int totalRuns,
        int wicketsLost,
        int ballsFaced,
        String oversNotation,
        String commentary,
        boolean inningsCompleted,
        String inningsCompletionReason,
        boolean matchCompleted,
        String matchResultSummary,
        MatchResultType matchResultType
) {
}
