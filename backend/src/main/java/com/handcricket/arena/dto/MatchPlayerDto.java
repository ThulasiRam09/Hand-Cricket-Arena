package com.handcricket.arena.dto;

import com.handcricket.arena.game.MatchResultType;

public record MatchPlayerDto(
        Long id,
        Long userId,
        String playerName,
        boolean isComputer,
        int battingOrder,
        int finalScore,
        int wicketsLost,
        int ballsFaced,
        boolean isReady,
        MatchResultType result
) {
}
