package com.handcricket.arena.ai;

public record AIContext(
        int inningsNumber,
        int totalRuns,
        int wicketsLost,
        int ballsFaced,
        Integer targetRuns,
        int maxBalls,
        int maxWickets,
        boolean aiIsBatting,
        Integer lastUserNumber,
        Integer prevUserNumber,
        AIDifficulty difficulty
) {
    /**
     * Maps current match situation into a discrete bucket for context-aware prediction.
     */
    public String situationBucket() {
        if (inningsNumber == 2 && targetRuns != null) {
            int needed = Math.max(0, targetRuns - totalRuns);
            int remainingBalls = (maxBalls == Integer.MAX_VALUE) ? 30 : Math.max(1, maxBalls - ballsFaced);
            double rrr = (needed * 6.0) / remainingBalls;
            if (rrr >= 24.0 || needed <= 10) {
                return "CHASE_PRESSURE";
            }
        }
        if (maxWickets > 0 && (maxWickets - wicketsLost) <= 1) {
            return "LOW_WICKETS";
        }
        if (maxBalls != Integer.MAX_VALUE && maxBalls > 0) {
            double progress = (double) ballsFaced / maxBalls;
            if (progress < 0.34) return "EARLY";
            if (progress < 0.72) return "MIDDLE";
            return "DEATH";
        }
        if (ballsFaced < 6) return "EARLY";
        if (ballsFaced < 18) return "MIDDLE";
        return "DEATH";
    }
}
