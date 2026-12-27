package com.handcricket.arena.ai;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * In-memory mutable representation of a player's adaptive AI profile.
 * Serialized to/from PostgreSQL TEXT JSON columns via AIProfileService.
 */
public class PlayerAIProfileState {
    public static final int NUM_CHOICES = 10;
    public static final int MAX_RECENT = 30;

    private int[] battingCounts = new int[NUM_CHOICES];
    private int[] bowlingCounts = new int[NUM_CHOICES];
    private int[][] battingTransitions = new int[NUM_CHOICES][NUM_CHOICES];
    private int[][] bowlingTransitions = new int[NUM_CHOICES][NUM_CHOICES];
    private List<Integer> recentBatting = new ArrayList<>();
    private List<Integer> recentBowling = new ArrayList<>();
    private Map<String, int[]> situationalCounts = new HashMap<>();
    private int totalAiPredictions = 0;
    private int correctAiPredictions = 0;

    public PlayerAIProfileState() {
        ensureTransitions();
    }

    public void ensureTransitions() {
        if (battingCounts == null || battingCounts.length != NUM_CHOICES) {
            battingCounts = new int[NUM_CHOICES];
        }
        if (bowlingCounts == null || bowlingCounts.length != NUM_CHOICES) {
            bowlingCounts = new int[NUM_CHOICES];
        }
        if (battingTransitions == null || battingTransitions.length != NUM_CHOICES) {
            battingTransitions = new int[NUM_CHOICES][NUM_CHOICES];
        } else {
            for (int i = 0; i < NUM_CHOICES; i++) {
                if (battingTransitions[i] == null || battingTransitions[i].length != NUM_CHOICES) {
                    battingTransitions[i] = new int[NUM_CHOICES];
                }
            }
        }
        if (bowlingTransitions == null || bowlingTransitions.length != NUM_CHOICES) {
            bowlingTransitions = new int[NUM_CHOICES][NUM_CHOICES];
        } else {
            for (int i = 0; i < NUM_CHOICES; i++) {
                if (bowlingTransitions[i] == null || bowlingTransitions[i].length != NUM_CHOICES) {
                    bowlingTransitions[i] = new int[NUM_CHOICES];
                }
            }
        }
        if (recentBatting == null) recentBatting = new ArrayList<>();
        if (recentBowling == null) recentBowling = new ArrayList<>();
        if (situationalCounts == null) situationalCounts = new HashMap<>();
    }

    public void recordObservation(boolean userWasBatting, int userChoice, Integer lastUserChoice, String situationBucket) {
        if (userChoice < 1 || userChoice > NUM_CHOICES) return;
        ensureTransitions();
        int idx = userChoice - 1;
        if (userWasBatting) {
            battingCounts[idx]++;
            if (lastUserChoice != null && lastUserChoice >= 1 && lastUserChoice <= NUM_CHOICES) {
                battingTransitions[lastUserChoice - 1][idx]++;
            }
            recentBatting.add(userChoice);
            while (recentBatting.size() > MAX_RECENT) {
                recentBatting.remove(0);
            }
        } else {
            bowlingCounts[idx]++;
            if (lastUserChoice != null && lastUserChoice >= 1 && lastUserChoice <= NUM_CHOICES) {
                bowlingTransitions[lastUserChoice - 1][idx]++;
            }
            recentBowling.add(userChoice);
            while (recentBowling.size() > MAX_RECENT) {
                recentBowling.remove(0);
            }
        }
        String key = (userWasBatting ? "BAT_" : "BOWL_") + situationBucket;
        int[] bucket = situationalCounts.computeIfAbsent(key, k -> new int[NUM_CHOICES]);
        if (bucket.length == NUM_CHOICES) {
            bucket[idx]++;
        }
    }

    public int totalObservations(boolean batting) {
        int[] counts = batting ? battingCounts : bowlingCounts;
        int sum = 0;
        for (int c : counts) sum += c;
        return sum;
    }

    public int[] getBattingCounts() { return battingCounts; }
    public void setBattingCounts(int[] battingCounts) { this.battingCounts = battingCounts; }

    public int[] getBowlingCounts() { return bowlingCounts; }
    public void setBowlingCounts(int[] bowlingCounts) { this.bowlingCounts = bowlingCounts; }

    public int[][] getBattingTransitions() { return battingTransitions; }
    public void setBattingTransitions(int[][] battingTransitions) { this.battingTransitions = battingTransitions; }

    public int[][] getBowlingTransitions() { return bowlingTransitions; }
    public void setBowlingTransitions(int[][] bowlingTransitions) { this.bowlingTransitions = bowlingTransitions; }

    public List<Integer> getRecentBatting() { return recentBatting; }
    public void setRecentBatting(List<Integer> recentBatting) { this.recentBatting = recentBatting; }

    public List<Integer> getRecentBowling() { return recentBowling; }
    public void setRecentBowling(List<Integer> recentBowling) { this.recentBowling = recentBowling; }

    public Map<String, int[]> getSituationalCounts() { return situationalCounts; }
    public void setSituationalCounts(Map<String, int[]> situationalCounts) { this.situationalCounts = situationalCounts; }

    public int getTotalAiPredictions() { return totalAiPredictions; }
    public void setTotalAiPredictions(int totalAiPredictions) { this.totalAiPredictions = totalAiPredictions; }

    public int getCorrectAiPredictions() { return correctAiPredictions; }
    public void setCorrectAiPredictions(int correctAiPredictions) { this.correctAiPredictions = correctAiPredictions; }
}
