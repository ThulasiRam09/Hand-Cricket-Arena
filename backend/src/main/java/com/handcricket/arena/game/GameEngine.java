package com.handcricket.arena.game;

import org.springframework.stereotype.Component;

@Component
public class GameEngine {

    /**
     * Resolves a single delivery between batter and opponent (bowler) given current innings state and match rules.
     */
    public DeliveryOutcome resolveDelivery(
            int deliveryNumber,
            int batterNumber,
            int opponentNumber,
            InningsState inningsState,
            MatchRuleConfig rules
    ) {
        if (batterNumber < 1 || batterNumber > 10) {
            throw new IllegalArgumentException("Batter selection must be between 1 and 10. Received: " + batterNumber);
        }
        if (opponentNumber < 1 || opponentNumber > 10) {
            throw new IllegalArgumentException("Opponent selection must be between 1 and 10. Received: " + opponentNumber);
        }
        if (inningsState.getStatus() == InningsStatus.COMPLETED) {
            throw new IllegalStateException("Cannot resolve delivery on an already completed innings.");
        }

        // Each valid delivery increments balls faced
        inningsState.incrementBalls();

        boolean isWicket = (batterNumber == opponentNumber);
        int runsScored = 0;
        String commentary;

        if (isWicket) {
            inningsState.incrementWickets();
            commentary = generateWicketCommentary(batterNumber);
        } else {
            runsScored = batterNumber;
            inningsState.addRuns(runsScored);
            commentary = generateRunsCommentary(runsScored, batterNumber, opponentNumber);
        }

        boolean inningsCompleted = false;
        String inningsCompletionReason = null;
        boolean matchCompleted = false;
        String matchResultSummary = null;
        MatchResultType matchResultType = null;

        int currentRuns = inningsState.getTotalRuns();
        int currentWickets = inningsState.getWicketsLost();
        int currentBalls = inningsState.getBallsFaced();
        Integer target = inningsState.getTargetRuns();

        if (inningsState.getInningsNumber() == 1) {
            // First Innings completion checks
            if (currentWickets >= rules.getMaxWickets()) {
                inningsCompleted = true;
                inningsCompletionReason = "ALL_OUT";
                inningsState.setStatus(InningsStatus.COMPLETED);
                inningsState.setCompletionReason("ALL_OUT");
            } else if (rules.isOversBased() && currentBalls >= rules.getMaxBalls()) {
                inningsCompleted = true;
                inningsCompletionReason = "OVERS_EXHAUSTED";
                inningsState.setStatus(InningsStatus.COMPLETED);
                inningsState.setCompletionReason("OVERS_EXHAUSTED");
            }

            if (inningsCompleted && rules.isSingleInnings()) {
                String oversStr = CricketNotationHelper.toOversNotation(currentBalls);
                matchCompleted = true;
                matchResultType = MatchResultType.WON;
                matchResultSummary = "Single Innings Complete! Final Score: " + currentRuns + "/" + currentWickets + " (" + oversStr + " overs).";
            }
        } else {
            // Second Innings (Chasing)
            if (target != null && currentRuns >= target) {
                // Immediate win for chasing team
                inningsCompleted = true;
                inningsCompletionReason = "TARGET_CHASED";
                matchCompleted = true;
                matchResultType = MatchResultType.WON; // from the perspective of chasing team
                int wicketsInHand = rules.getMaxWickets() - currentWickets;
                matchResultSummary = "Chasing team won by " + wicketsInHand + (wicketsInHand == 1 ? " wicket!" : " wickets!");
                inningsState.setStatus(InningsStatus.COMPLETED);
                inningsState.setCompletionReason("TARGET_CHASED");
            } else if (currentWickets >= rules.getMaxWickets()) {
                // All out in second innings
                inningsCompleted = true;
                inningsCompletionReason = "ALL_OUT";
                matchCompleted = true;
                inningsState.setStatus(InningsStatus.COMPLETED);
                inningsState.setCompletionReason("ALL_OUT");

                int defendingScore = (target != null) ? target - 1 : 0;
                if (currentRuns == defendingScore) {
                    matchResultType = MatchResultType.TIED;
                    matchResultSummary = "Match Tied! Both teams scored " + currentRuns + " runs.";
                } else {
                    matchResultType = MatchResultType.LOST; // chasing team lost
                    int runDeficit = defendingScore - currentRuns;
                    matchResultSummary = "Defending team won by " + runDeficit + (runDeficit == 1 ? " run!" : " runs!");
                }
            } else if (rules.isOversBased() && currentBalls >= rules.getMaxBalls()) {
                // Overs completed in second innings without reaching target
                inningsCompleted = true;
                inningsCompletionReason = "OVERS_EXHAUSTED";
                matchCompleted = true;
                inningsState.setStatus(InningsStatus.COMPLETED);
                inningsState.setCompletionReason("OVERS_EXHAUSTED");

                int defendingScore = (target != null) ? target - 1 : 0;
                if (currentRuns == defendingScore) {
                    matchResultType = MatchResultType.TIED;
                    matchResultSummary = "Match Tied! Both teams scored " + currentRuns + " runs.";
                } else {
                    matchResultType = MatchResultType.LOST; // chasing team lost
                    int runDeficit = defendingScore - currentRuns;
                    matchResultSummary = "Defending team won by " + runDeficit + (runDeficit == 1 ? " run!" : " runs!");
                }
            }
        }

        String oversNotation = CricketNotationHelper.toOversNotation(currentBalls);

        return new DeliveryOutcome(
                deliveryNumber,
                batterNumber,
                opponentNumber,
                runsScored,
                isWicket,
                currentRuns,
                currentWickets,
                currentBalls,
                oversNotation,
                commentary,
                inningsCompleted,
                inningsCompletionReason,
                matchCompleted,
                matchResultSummary,
                matchResultType
        );
    }

    public int calculateTarget(int firstInningsScore) {
        return firstInningsScore + 1;
    }

    private String generateWicketCommentary(int number) {
        return switch (number) {
            case 1 -> "OUT! Clean bowled on a 1! Both matched!";
            case 6 -> "DISMISSED! Caught on the boundary fence trying to hit a 6!";
            case 10 -> "WHAT A CATCH! Sky-high heave on 10 caught right on the ropes!";
            default -> "OUT! Batter and bowler both chose " + number + "! Timber strikes!";
        };
    }

    private String generateRunsCommentary(int runs, int batter, int bowler) {
        return switch (runs) {
            case 1 -> "Quick single taken. (Batter: " + batter + ", Bowler: " + bowler + ")";
            case 2 -> "Neatly clipped through the gap for a brace of runs.";
            case 3 -> "Superb running between the wickets, converts two into three!";
            case 4 -> "FOUR! Glorious drive speeding across the stadium turf to the ropes!";
            case 5 -> "5 runs scored! Excellent placement and agility!";
            case 6 -> "SIX! Straight into the floodlights! Huge maximum!";
            case 7 -> "7 runs scored! Power hitting with deep fielding work!";
            case 8 -> "8 runs! Stupendous connection!";
            case 9 -> "9 runs! Incredible strokeplay rocketing into the deep!";
            case 10 -> "MAXIMUM TEN! Out of the stadium! Absolute rocket shot!";
            default -> runs + " runs added to the scoreboard.";
        };
    }
}
