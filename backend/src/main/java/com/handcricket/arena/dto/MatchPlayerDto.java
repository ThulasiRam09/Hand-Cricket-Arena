package com.handcricket.arena.dto;

import com.handcricket.arena.game.MatchResultType;

public record MatchPlayerDto(
        Long id,
        Long userId,
        String playerName,
        String avatarUrl,
        boolean isComputer,
        int battingOrder,
        int finalScore,
        int wicketsLost,
        int ballsFaced,
        int wicketsTaken,
        boolean isReady,
        boolean online,
        MatchResultType result
) {
}
