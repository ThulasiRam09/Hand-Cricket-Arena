package com.handcricket.arena.game.strategy;

import java.util.ArrayList;
import java.util.List;

public class DeterministicOpponentStrategy implements OpponentStrategy {

    private final List<Integer> plannedNumbers;
    private int currentIndex = 0;
    private final int fallbackNumber;

    public DeterministicOpponentStrategy(List<Integer> numbers) {
        this.plannedNumbers = new ArrayList<>(numbers);
        this.fallbackNumber = 1;
    }

    public DeterministicOpponentStrategy(List<Integer> numbers, int fallbackNumber) {
        this.plannedNumbers = new ArrayList<>(numbers);
        this.fallbackNumber = fallbackNumber;
    }

    @Override
    public int chooseNumber(int inningsNumber, int currentScore, int wicketsLost, Integer targetRuns, boolean isBatting) {
        if (currentIndex < plannedNumbers.size()) {
            return plannedNumbers.get(currentIndex++);
        }
        return fallbackNumber;
    }

    public void reset() {
        this.currentIndex = 0;
    }
}
