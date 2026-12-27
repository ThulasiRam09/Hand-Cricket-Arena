package com.handcricket.arena.ai;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Random;

/**
 * Context-aware adaptive probabilistic engine used for Expert and Legendary difficulty levels.
 * Adds match-phase situational conditioning (EARLY, MIDDLE, DEATH, LOW_WICKETS, CHASE_PRESSURE)
 * and risk-calibrated expected-value batting decisions.
 */
@Component
public class ContextAwarePredictionStrategy implements AIPredictionStrategy {

    private final AdaptivePredictionStrategy adaptiveStrategy;
    private final Random random;

    @Autowired
    public ContextAwarePredictionStrategy(AdaptivePredictionStrategy adaptiveStrategy) {
        this(adaptiveStrategy, new SecureRandom());
    }

    public ContextAwarePredictionStrategy(AdaptivePredictionStrategy adaptiveStrategy, Random random) {
        this.adaptiveStrategy = adaptiveStrategy;
        this.random = random;
    }

    @Override
    public String name() {
        return "CONTEXT_AWARE_ADAPTIVE";
    }

    @Override
    public AIPredictionResult predict(PlayerAIProfileState profile, AIContext context) {
        profile.ensureTransitions();
        boolean userIsBatting = !context.aiIsBatting();
        double[] adaptiveProbs = adaptiveStrategy.estimateUserDistribution(profile, context);

        String bucketKey = (userIsBatting ? "BAT_" : "BOWL_") + context.situationBucket();
        int[] bucketCounts = profile.getSituationalCounts().get(bucketKey);

        double[] blended;
        if (bucketCounts != null && bucketCounts.length == PlayerAIProfileState.NUM_CHOICES) {
            int bucketTotal = 0;
            for (int c : bucketCounts) bucketTotal += c;
            if (bucketTotal >= 3) {
                double[] contextDist = FrequencyPredictionStrategy.laplaceProbabilities(bucketCounts, 0.5);
                double contextWeight = Math.min(0.45, bucketTotal / 18.0);
                blended = new double[PlayerAIProfileState.NUM_CHOICES];
                for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
                    blended[i] = (1.0 - contextWeight) * adaptiveProbs[i] + contextWeight * contextDist[i];
                }
                blended = FrequencyPredictionStrategy.normalize(blended);
            } else {
                blended = adaptiveProbs;
            }
        } else {
            blended = adaptiveProbs;
        }

        AIDifficulty difficulty = context.difficulty() != null ? context.difficulty() : AIDifficulty.EXPERT;
        double exponent = difficulty == AIDifficulty.LEGENDARY ? 2.15 : 1.75;
        double[] sharpened = AdaptivePredictionStrategy.sharpen(blended, exponent);

        int totalSamples = profile.totalObservations(userIsBatting);
        int predictedUser = FrequencyPredictionStrategy.argMax(sharpened) + 1;
        double confidence = FrequencyPredictionStrategy.computeConfidence(sharpened, totalSamples);

        int chosenNumber;
        if (random.nextDouble() < difficulty.getExplorationEpsilon()) {
            chosenNumber = 1 + random.nextInt(10);
        } else if (context.aiIsBatting()) {
            double riskFactor = computeBattingRiskFactor(context);
            double temp = difficulty == AIDifficulty.LEGENDARY ? 0.65 : 0.85;
            chosenNumber = FrequencyPredictionStrategy.sampleBattingEv(sharpened, riskFactor, temp, random);
        } else {
            // Mix top prediction slightly with probability sampling so AI remains unpredictable
            if (difficulty == AIDifficulty.LEGENDARY && confidence >= 0.45 && random.nextDouble() < 0.35) {
                chosenNumber = predictedUser;
            } else {
                chosenNumber = FrequencyPredictionStrategy.sampleCategorical(sharpened, random) + 1;
            }
        }

        return new AIPredictionResult(chosenNumber, predictedUser, confidence, name(), sharpened);
    }

    private double computeBattingRiskFactor(AIContext context) {
        int wicketsLeft = Math.max(1, context.maxWickets() - context.wicketsLost());
        double baseRisk = wicketsLeft <= 1 ? 4.2 : wicketsLeft <= 3 ? 3.0 : 2.1;

        if (context.inningsNumber() == 2 && context.targetRuns() != null) {
            int needed = Math.max(0, context.targetRuns() - context.totalRuns());
            int remainingBalls = context.maxBalls() == Integer.MAX_VALUE ? 24 : Math.max(1, context.maxBalls() - context.ballsFaced());
            double rrr = (needed * 6.0) / remainingBalls;
            if (rrr >= 42.0) {
                // Behind the rate: tolerate more risk for big numbers
                baseRisk *= 0.65;
            } else if (rrr <= 18.0) {
                // Ahead of the rate: play safer
                baseRisk *= 1.35;
            }
        }
        return baseRisk;
    }
}
