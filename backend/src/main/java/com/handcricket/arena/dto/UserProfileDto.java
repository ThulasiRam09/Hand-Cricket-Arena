package com.handcricket.arena.dto;

import java.time.Instant;

public record UserProfileDto(
        Long id,
        String username,
        String email,
        Instant memberSince,
        int matchesPlayed,
        int matchesWon,
        int matchesLost,
        int matchesTied,
        double winPercentage,
        int highestScore,
        int totalRuns
) {
}
