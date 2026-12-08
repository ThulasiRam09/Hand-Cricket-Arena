package com.handcricket.arena.dto;

public record LeaderboardDto(
        int rank,
        Long userId,
        String username,
        int matchesPlayed,
        int matchesWon,
        int matchesLost,
        int matchesTied,
        double winPercentage,
        int highestScore,
        int totalRuns
) {
}
