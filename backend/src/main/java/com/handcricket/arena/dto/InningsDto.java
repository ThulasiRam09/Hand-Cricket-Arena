package com.handcricket.arena.dto;

import com.handcricket.arena.game.InningsStatus;

import java.util.List;

public record InningsDto(
        Long id,
        int inningsNumber,
        String battingPlayerName,
        Long battingPlayerId,
        String bowlingPlayerName,
        Long bowlingPlayerId,
        int totalRuns,
        int wicketsLost,
        int ballsFaced,
        String oversNotation,
        Integer targetRuns,
        InningsStatus status,
        String completionReason,
        List<DeliveryDto> deliveries
) {
}
