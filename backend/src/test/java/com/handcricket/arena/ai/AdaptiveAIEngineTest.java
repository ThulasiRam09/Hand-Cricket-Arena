package com.handcricket.arena.ai;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Random;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Adaptive AI Prediction Engine Statistical & Behavioral Tests")
class AdaptiveAIEngineTest {

    @Test
    @DisplayName("Adaptive and ContextAware strategies significantly outperform 10% random baseline on patterned player")
    void testAdaptiveBeatsRandomBaselineWithVariance() {
        FrequencyPredictionStrategy freq = new FrequencyPredictionStrategy(new Random(42));
        AdaptivePredictionStrategy adaptive = new AdaptivePredictionStrategy(new Random(42));
        ContextAwarePredictionStrategy contextAware = new ContextAwarePredictionStrategy(adaptive, new Random(42));

        PlayerAIProfileState profile = new PlayerAIProfileState();

        // Simulate a patterned player favoring 6 -> 4 -> 7 -> 6 with some noise
        int[] pattern = {6, 4, 7, 6, 4, 6, 7, 6, 4, 2};
        Integer last = null;
        int adaptiveHits = 0;
        int contextHits = 0;
        int freqHits = 0;
        int trials = 120;
        Set<Integer> distinctChosen = new HashSet<>();

        for (int i = 0; i < trials; i++) {
            int actual = pattern[i % pattern.length];
            AIContext ctx = new AIContext(1, i * 3, 1, i % 12, null, 30, 10, false, last, null, AIDifficulty.LEGENDARY);

            if (i >= 20) {
                AIPredictionResult fr = freq.predict(profile, ctx);
                AIPredictionResult ar = adaptive.predict(profile, ctx);
                AIPredictionResult cr = contextAware.predict(profile, ctx);

                assertTrue(cr.chosenNumber() >= 1 && cr.chosenNumber() <= 10);
                distinctChosen.add(cr.chosenNumber());

                if (fr.predictedUserNumber() == actual) freqHits++;
                if (ar.predictedUserNumber() == actual) adaptiveHits++;
                if (cr.predictedUserNumber() == actual) contextHits++;
            }

            profile.recordObservation(true, actual, last, ctx.situationBucket());
            last = actual;
        }

        int evaluated = trials - 20;
        double adaptiveAcc = (double) adaptiveHits / evaluated;
        double contextAcc = (double) contextHits / evaluated;
        double freqAcc = (double) freqHits / evaluated;

        assertTrue(freqAcc > 0.20, "Frequency strategy should exceed 20% on biased player, got " + freqAcc);
        assertTrue(adaptiveAcc > 0.40, "Adaptive Markov strategy should exceed 40% on patterned player, got " + adaptiveAcc);
        assertTrue(contextAcc > 0.40, "ContextAware strategy should exceed 40% on patterned player, got " + contextAcc);
        assertTrue(distinctChosen.size() >= 3, "AI must maintain controlled randomness (chosen >= 3 distinct numbers)");
    }

    @Test
    @DisplayName("AI batting avoids predictable bowler number while pursuing positive expected value")
    void testAiBattingAvoidsPredictableBowler() {
        AdaptivePredictionStrategy adaptive = new AdaptivePredictionStrategy(new Random(7));
        ContextAwarePredictionStrategy contextAware = new ContextAwarePredictionStrategy(adaptive, new Random(7));
        PlayerAIProfileState profile = new PlayerAIProfileState();

        // User ALWAYS bowls 10
        for (int i = 0; i < 40; i++) {
            profile.recordObservation(false, 10, 10, "EARLY");
        }

        int pickedTen = 0;
        int trials = 100;
        for (int i = 0; i < trials; i++) {
            AIContext ctx = new AIContext(2, 10, 1, 5, 50, 30, 10, true, 10, 10, AIDifficulty.EXPERT);
            AIPredictionResult res = contextAware.predict(profile, ctx);
            if (res.chosenNumber() == 10) pickedTen++;
        }

        assertTrue(pickedTen < 25, "AI batting should strongly avoid user's predictable bowl (10); picked " + pickedTen + "/100");
    }

    @Test
    @DisplayName("All 5 AIDifficulty levels resolve cleanly from string")
    void testDifficultyParsing() {
        assertEquals(AIDifficulty.BEGINNER, AIDifficulty.fromString("beginner"));
        assertEquals(AIDifficulty.INTERMEDIATE, AIDifficulty.fromString(null));
        assertEquals(AIDifficulty.ADVANCED, AIDifficulty.fromString("ADVANCED"));
        assertEquals(AIDifficulty.EXPERT, AIDifficulty.fromString("Expert"));
        assertEquals(AIDifficulty.LEGENDARY, AIDifficulty.fromString("legendary"));
        assertEquals(AIDifficulty.INTERMEDIATE, AIDifficulty.fromString("unknown_value"));
    }
}
