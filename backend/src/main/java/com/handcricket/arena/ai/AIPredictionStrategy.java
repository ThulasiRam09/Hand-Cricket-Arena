package com.handcricket.arena.ai;

/**
 * Replaceable strategy interface for the HandCricket Arena adaptive probabilistic AI engine.
 */
public interface AIPredictionStrategy {
    String name();
    AIPredictionResult predict(PlayerAIProfileState profile, AIContext context);
}
