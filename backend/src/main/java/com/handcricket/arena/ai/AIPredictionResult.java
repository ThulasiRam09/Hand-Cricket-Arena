package com.handcricket.arena.ai;

public record AIPredictionResult(
        int chosenNumber,
        int predictedUserNumber,
        double confidence,
        String strategyName,
        double[] probabilities
) {
}
