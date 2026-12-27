package com.handcricket.arena.ai;

import java.util.Arrays;

public enum AIDifficulty {
    BEGINNER(
            "Beginner",
            "Mostly random deliveries with minimal pattern tracking. Ideal for learning the ropes.",
            0.80, 0.15, 1, "#22C55E"
    ),
    INTERMEDIATE(
            "Intermediate",
            "Basic frequency analysis with light recency weighting across your recent shots.",
            0.35, 0.50, 2, "#38BDF8"
    ),
    ADVANCED(
            "Advanced",
            "Combines frequency, recency decay, and Markov transition patterns with phase awareness.",
            0.22, 0.75, 3, "#F59E0B"
    ),
    EXPERT(
            "Expert",
            "Deep cross-match adaptation with strong confidence weighting and batting risk control.",
            0.14, 0.88, 4, "#F97316"
    ),
    LEGENDARY(
            "Legendary",
            "Maximum probabilistic adaptation across your full history with strategic EV batting and controlled variance.",
            0.08, 0.96, 5, "#EF4444"
    );

    private final String label;
    private final String description;
    private final double explorationEpsilon;
    private final double adaptationWeight;
    private final int tier;
    private final String accentColor;

    AIDifficulty(String label, String description, double explorationEpsilon, double adaptationWeight, int tier, String accentColor) {
        this.label = label;
        this.description = description;
        this.explorationEpsilon = explorationEpsilon;
        this.adaptationWeight = adaptationWeight;
        this.tier = tier;
        this.accentColor = accentColor;
    }

    public String getLabel() { return label; }
    public String getDescription() { return description; }
    public double getExplorationEpsilon() { return explorationEpsilon; }
    public double getAdaptationWeight() { return adaptationWeight; }
    public int getTier() { return tier; }
    public String getAccentColor() { return accentColor; }

    public static AIDifficulty fromString(String value) {
        if (value == null || value.isBlank()) {
            return INTERMEDIATE;
        }
        return Arrays.stream(values())
                .filter(d -> d.name().equalsIgnoreCase(value.trim()))
                .findFirst()
                .orElse(INTERMEDIATE);
    }
}
