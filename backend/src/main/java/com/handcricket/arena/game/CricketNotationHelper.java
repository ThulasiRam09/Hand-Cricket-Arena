package com.handcricket.arena.game;

public final class CricketNotationHelper {

    private CricketNotationHelper() {
        // Prevent instantiation
    }

    /**
     * Converts a raw count of balls bowled into standard cricket over notation.
     * Examples:
     * 0 balls -> "0.0"
     * 1 ball  -> "0.1"
     * 5 balls -> "0.5"
     * 6 balls -> "1.0"
     * 7 balls -> "1.1"
     */
    public static String toOversNotation(int balls) {
        if (balls < 0) {
            return "0.0";
        }
        int completedOvers = balls / 6;
        int remainingBalls = balls % 6;
        return completedOvers + "." + remainingBalls;
    }
}
