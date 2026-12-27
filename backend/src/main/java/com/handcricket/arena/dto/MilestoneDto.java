package com.handcricket.arena.dto;

import java.time.Instant;

public record MilestoneDto(
        Long id,
        int inningsNumber,
        Long matchPlayerId,
        String playerName,
        String avatarUrl,
        boolean isComputer,
        int milestoneRuns,
        String tier, // QUARTER_CENTURY | HALF_CENTURY | SEVENTY_FIVE | CENTURY | DADDY_HUNDRED | DOUBLE_CENTURY
        int scoreAtMilestone,
        int ballsAtMilestone,
        Instant createdAt
) {}
