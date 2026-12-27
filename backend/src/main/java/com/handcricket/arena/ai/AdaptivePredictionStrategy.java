package com.handcricket.arena.ai;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.List;
import java.util.Random;

/**
 * Adaptive probabilistic prediction strategy combining:
 * 1. Global Laplace-smoothed frequency (30%)
 * 2. Exponentially-decayed recency-weighted frequency over recent choices (35%)
 * 3. First-order Markov transition probability P(next | lastUserNumber) (25%)
 * 4. Consecutive repeat tendency adjustment (10%)
 */
@Component
public class AdaptivePredictionStrategy implements AIPredictionStrategy {

    private static final double DECAY = 0.90;
    private static final double ALPHA = 0.65;
    private final Random random;

    public AdaptivePredictionStrategy() {
        this(new SecureRandom());
    }

    public AdaptivePredictionStrategy(Random random) {
        this.random = random;
    }

    @Override
    public String name() {
        return "ADAPTIVE_MARKOV";
    }

    @Override
    public AIPredictionResult predict(PlayerAIProfileState profile, AIContext context) {
        double[] probs = estimateUserDistribution(profile, context);
        boolean userIsBatting = !context.aiIsBatting();
        int totalSamples = profile.totalObservations(userIsBatting);
        AIDifficulty difficulty = context.difficulty() != null ? context.difficulty() : AIDifficulty.ADVANCED;

        double[] sharpened = sharpen(probs, 1.0 + difficulty.getAdaptationWeight() * 0.9);
        int predictedUser = FrequencyPredictionStrategy.argMax(sharpened) + 1;
        double confidence = FrequencyPredictionStrategy.computeConfidence(sharpened, totalSamples);

        int chosenNumber;
        if (random.nextDouble() < difficulty.getExplorationEpsilon()) {
            chosenNumber = 1 + random.nextInt(10);
        } else if (context.aiIsBatting()) {
            chosenNumber = FrequencyPredictionStrategy.sampleBattingEv(sharpened, 2.2, 0.9, random);
        } else {
            chosenNumber = FrequencyPredictionStrategy.sampleCategorical(sharpened, random) + 1;
        }

        return new AIPredictionResult(chosenNumber, predictedUser, confidence, name(), sharpened);
    }

    public double[] estimateUserDistribution(PlayerAIProfileState profile, AIContext context) {
        profile.ensureTransitions();
        boolean userIsBatting = !context.aiIsBatting();
        int[] globalCounts = userIsBatting ? profile.getBattingCounts() : profile.getBowlingCounts();
        int[][] transitions = userIsBatting ? profile.getBattingTransitions() : profile.getBowlingTransitions();
        List<Integer> recent = userIsBatting ? profile.getRecentBatting() : profile.getRecentBowling();

        // 1. Global Laplace-smoothed frequency
        double[] globalDist = FrequencyPredictionStrategy.laplaceProbabilities(globalCounts, ALPHA);

        // 2. Recency-weighted frequency (last 30 choices, exponential decay)
        double[] recencyCounts = new double[PlayerAIProfileState.NUM_CHOICES];
        double weight = 1.0;
        for (int i = recent.size() - 1; i >= 0; i--) {
            int val = recent.get(i);
            if (val >= 1 && val <= PlayerAIProfileState.NUM_CHOICES) {
                recencyCounts[val - 1] += weight;
            }
            weight *= DECAY;
        }
        double[] recencyDist = new double[PlayerAIProfileState.NUM_CHOICES];
        double recSum = 0.0;
        for (double c : recencyCounts) recSum += c;
        double recDenom = recSum + ALPHA * PlayerAIProfileState.NUM_CHOICES;
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
            recencyDist[i] = (recencyCounts[i] + ALPHA) / recDenom;
        }

        // 3. First-order Markov transition P(next | last)
        double[] markovDist;
        Integer last = context.lastUserNumber();
        if (last != null && last >= 1 && last <= PlayerAIProfileState.NUM_CHOICES) {
            markovDist = FrequencyPredictionStrategy.laplaceProbabilities(transitions[last - 1], 0.5);
        } else {
            markovDist = globalDist;
        }

        // 4. Consecutive repeat tendency adjustment
        double[] repeatDist = new double[PlayerAIProfileState.NUM_CHOICES];
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) repeatDist[i] = 0.10;
        if (last != null && last >= 1 && last <= PlayerAIProfileState.NUM_CHOICES && recent.size() >= 3) {
            int repeats = 0;
            int pairs = 0;
            for (int i = 1; i < recent.size(); i++) {
                pairs++;
                if (recent.get(i).equals(recent.get(i - 1))) repeats++;
            }
            double repeatRate = pairs > 0 ? (double) repeats / pairs : 0.10;
            double remaining = Math.max(0.0, 1.0 - repeatRate) / (PlayerAIProfileState.NUM_CHOICES - 1);
            for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
                repeatDist[i] = (i == last - 1) ? repeatRate : remaining;
            }
        }

        double[] combined = new double[PlayerAIProfileState.NUM_CHOICES];
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
            combined[i] = 0.30 * globalDist[i]
                    + 0.35 * recencyDist[i]
                    + 0.25 * markovDist[i]
                    + 0.10 * repeatDist[i];
        }
        return FrequencyPredictionStrategy.normalize(combined);
    }

    public static double[] sharpen(double[] probs, double exponent) {
        double[] out = new double[probs.length];
        for (int i = 0; i < probs.length; i++) {
            out[i] = Math.pow(Math.max(1e-6, probs[i]), exponent);
        }
        return FrequencyPredictionStrategy.normalize(out);
    }
}
