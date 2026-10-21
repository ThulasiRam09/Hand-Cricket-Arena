package com.handcricket.arena.game.strategy;

import org.springframework.stereotype.Component;

import java.util.concurrent.ThreadLocalRandom;

@Component
public class RandomOpponentStrategy implements OpponentStrategy {

    @Override
    public int chooseNumber(int inningsNumber, int currentScore, int wicketsLost, Integer targetRuns, boolean isBatting) {
        // Uniform random selection between 1 and 10 (inclusive)
        return ThreadLocalRandom.current().nextInt(1, 11);
    }
}
