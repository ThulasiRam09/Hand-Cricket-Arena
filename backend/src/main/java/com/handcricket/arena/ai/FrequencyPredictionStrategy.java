package com.handcricket.arena.ai;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Random;

/**
 * Baseline frequency analysis strategy with Laplace smoothing and controlled randomness.
 * Used for Beginner and Intermediate difficulty levels.
 */
@Component
public class FrequencyPredictionStrategy implements AIPredictionStrategy {

    private static final double LAPLACE_ALPHA = 1.0;
    private final Random random;

    public FrequencyPredictionStrategy() {
        this(new SecureRandom());
    }

    public FrequencyPredictionStrategy(Random random) {
        this.random = random;
    }

    @Override
    public String name() {
        return "FREQUENCY_LAPLACE";
    }

    @Override
    public AIPredictionResult predict(PlayerAIProfileState profile, AIContext context) {
        profile.ensureTransitions();
        boolean userIsBatting = !context.aiIsBatting();
        int[] counts = userIsBatting ? profile.getBattingCounts() : profile.getBowlingCounts();

        double[] probs = laplaceProbabilities(counts, LAPLACE_ALPHA);
        int totalSamples = 0;
        for (int c : counts) totalSamples += c;

        AIDifficulty difficulty = context.difficulty() != null ? context.difficulty() : AIDifficulty.INTERMEDIATE;
        double[] blended = blendWithUniform(probs, 1.0 - difficulty.getAdaptationWeight());

        int predictedUser = argMax(blended) + 1;
        double confidence = computeConfidence(blended, totalSamples);

        int chosenNumber;
        if (random.nextDouble() < difficulty.getExplorationEpsilon()) {
            chosenNumber = 1 + random.nextInt(10);
        } else if (context.aiIsBatting()) {
            // Avoid predicted user bowling number while weighting higher runs
            chosenNumber = sampleBattingEv(blended, 1.0, 0.45, random);
        } else {
            chosenNumber = sampleCategorical(blended, random) + 1;
        }

        return new AIPredictionResult(chosenNumber, predictedUser, confidence, name(), blended);
    }

    public static double[] laplaceProbabilities(int[] counts, double alpha) {
        double[] probs = new double[PlayerAIProfileState.NUM_CHOICES];
        double total = 0.0;
        for (int c : counts) total += c;
        double denom = total + alpha * PlayerAIProfileState.NUM_CHOICES;
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
            probs[i] = (counts[i] + alpha) / denom;
        }
        return probs;
    }

    public static double[] blendWithUniform(double[] probs, double uniformWeight) {
        double w = Math.max(0.0, Math.min(1.0, uniformWeight));
        double[] out = new double[PlayerAIProfileState.NUM_CHOICES];
        double uniform = 1.0 / PlayerAIProfileState.NUM_CHOICES;
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
            out[i] = (1.0 - w) * probs[i] + w * uniform;
        }
        return normalize(out);
    }

    public static double[] normalize(double[] weights) {
        double sum = 0.0;
        for (double w : weights) sum += Math.max(0.0, w);
        double[] out = new double[weights.length];
        if (sum <= 0.0) {
            double u = 1.0 / weights.length;
            for (int i = 0; i < weights.length; i++) out[i] = u;
            return out;
        }
        for (int i = 0; i < weights.length; i++) {
            out[i] = Math.max(0.0, weights[i]) / sum;
        }
        return out;
    }

    public static double computeConfidence(double[] probs, int totalSamples) {
        double maxP = 0.0;
        for (double p : probs) {
            if (p > maxP) maxP = p;
        }
        double sampleFactor = Math.min(1.0, totalSamples / 20.0);
        double edgeOverUniform = Math.max(0.0, (maxP - 0.10) / 0.45);
        double raw = 0.10 + 0.85 * sampleFactor * Math.min(1.0, edgeOverUniform);
        return Math.round(Math.max(0.10, Math.min(0.95, raw)) * 1000.0) / 1000.0;
    }

    public static int argMax(double[] arr) {
        int best = 0;
        for (int i = 1; i < arr.length; i++) {
            if (arr[i] > arr[best]) best = i;
        }
        return best;
    }

    public static int sampleCategorical(double[] probs, Random random) {
        double r = random.nextDouble();
        double cumulative = 0.0;
        for (int i = 0; i < probs.length; i++) {
            cumulative += probs[i];
            if (r <= cumulative) return i;
        }
        return probs.length - 1;
    }

    public static int sampleBattingEv(double[] userBowlProbs, double riskFactor, double temperature, Random random) {
        double[] scores = new double[PlayerAIProfileState.NUM_CHOICES];
        for (int i = 0; i < PlayerAIProfileState.NUM_CHOICES; i++) {
            int runValue = i + 1;
            double dismissalRisk = Math.min(0.95, riskFactor * userBowlProbs[i]);
            scores[i] = runValue * (1.0 - dismissalRisk);
        }
        // Softmax over EV scores
        double maxScore = Double.NEGATIVE_INFINITY;
        for (double s : scores) if (s > maxScore) maxScore = s;
        double temp = Math.max(0.25, temperature);
        double[] expWeights = new double[scores.length];
        for (int i = 0; i < scores.length; i++) {
            expWeights[i] = Math.exp((scores[i] - maxScore) / temp);
        }
        return sampleCategorical(normalize(expWeights), random) + 1;
    }
}
