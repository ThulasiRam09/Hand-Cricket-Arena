package com.handcricket.arena.dto;

import java.util.List;

public record OverSummaryDto(
        int overNumber,
        int runsInOver,
        int wicketsInOver,
        int ballsInOver,
        List<String> balls,
        Integer nextOverNumber
) {}
