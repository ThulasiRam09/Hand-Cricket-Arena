package com.handcricket.arena.game.strategy;

public interface OpponentStrategy {
    /**
     * Choose a number between 1 and 10.
     *
     * @param inningsNumber current innings (1 or 2)
     * @param currentScore current runs scored in this innings
     * @param wicketsLost current wickets lost in this innings
     * @param targetRuns target runs to win if chasing, or null if first innings
     * @param isBatting true if computer is batting, false if bowling
     * @return an integer between 1 and 10
     */
    int chooseNumber(int inningsNumber, int currentScore, int wicketsLost, Integer targetRuns, boolean isBatting);
}
