package com.handcricket.arena.game;

import com.handcricket.arena.game.strategy.DeterministicOpponentStrategy;
import com.handcricket.arena.game.strategy.RandomOpponentStrategy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("GameEngine Core Rules and Edge Cases Test Suite")
class GameEngineTest {

    private GameEngine gameEngine;

    @BeforeEach
    void setUp() {
        gameEngine = new GameEngine();
    }

    @Test
    @DisplayName("Valid scoring when batter and bowler choose different numbers")
    void testValidScoringDifferentNumbers() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 1, 10);

        DeliveryOutcome outcome = gameEngine.resolveDelivery(1, 6, 4, state, rules);

        assertEquals(6, outcome.runsScored());
        assertFalse(outcome.isWicket());
        assertEquals(6, outcome.totalRuns());
        assertEquals(0, outcome.wicketsLost());
        assertEquals(1, outcome.ballsFaced());
        assertEquals("0.1", outcome.oversNotation());
        assertFalse(outcome.inningsCompleted());
    }

    @Test
    @DisplayName("Dismissal when batter and bowler choose matching numbers")
    void testMatchingNumbersCausesDismissal() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 1, 10);

        DeliveryOutcome outcome = gameEngine.resolveDelivery(1, 5, 5, state, rules);

        assertEquals(0, outcome.runsScored(), "No runs should be awarded on a dismissal");
        assertTrue(outcome.isWicket());
        assertEquals(0, outcome.totalRuns());
        assertEquals(1, outcome.wicketsLost());
        assertEquals(1, outcome.ballsFaced());
        assertEquals("0.1", outcome.oversNotation());
        assertTrue(outcome.commentary().contains("OUT"));
    }

    @Test
    @DisplayName("Invalid input numbers reject with IllegalArgumentException")
    void testInvalidInputValidation() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 1, 10);

        // Batter out of range
        assertThrows(IllegalArgumentException.class, () ->
                gameEngine.resolveDelivery(1, 0, 5, state, rules));
        assertThrows(IllegalArgumentException.class, () ->
                gameEngine.resolveDelivery(1, 11, 5, state, rules));

        // Bowler out of range
        assertThrows(IllegalArgumentException.class, () ->
                gameEngine.resolveDelivery(1, 4, -1, state, rules));
        assertThrows(IllegalArgumentException.class, () ->
                gameEngine.resolveDelivery(1, 4, 12, state, rules));
    }

    @Test
    @DisplayName("Overs completion ends innings after configured deliveries (e.g. 1 over = 6 balls)")
    void testOversCompletionEndsInnings() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 1, 10); // 1 over = 6 balls

        for (int i = 1; i <= 5; i++) {
            DeliveryOutcome outcome = gameEngine.resolveDelivery(i, 2, 3, state, rules);
            assertFalse(outcome.inningsCompleted(), "Innings should not complete before 6 balls");
        }

        // 6th ball
        DeliveryOutcome lastOutcome = gameEngine.resolveDelivery(6, 4, 1, state, rules);
        assertTrue(lastOutcome.inningsCompleted(), "Innings must complete on 6th ball");
        assertEquals("OVERS_EXHAUSTED", lastOutcome.inningsCompletionReason());
        assertEquals(6, lastOutcome.ballsFaced());
        assertEquals("1.0", lastOutcome.oversNotation());
        assertEquals(14, lastOutcome.totalRuns()); // 5 * 2 + 4 = 14
        assertEquals(InningsStatus.COMPLETED, state.getStatus());
    }

    @Test
    @DisplayName("Wicket-limit completion ends innings immediately when all wickets fall")
    void testWicketLimitCompletionEndsInnings() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.WICKETS, null, 2); // 2 wickets limit

        // 1st wicket
        DeliveryOutcome outcome1 = gameEngine.resolveDelivery(1, 3, 3, state, rules);
        assertTrue(outcome1.isWicket());
        assertFalse(outcome1.inningsCompleted());

        // 2nd wicket
        DeliveryOutcome outcome2 = gameEngine.resolveDelivery(2, 7, 7, state, rules);
        assertTrue(outcome2.isWicket());
        assertTrue(outcome2.inningsCompleted(), "Innings must end when 2nd wicket falls");
        assertEquals("ALL_OUT", outcome2.inningsCompletionReason());
        assertEquals(2, outcome2.wicketsLost());
        assertEquals(InningsStatus.COMPLETED, state.getStatus());
    }

    @Test
    @DisplayName("Successful chase in second innings ends match immediately upon reaching target")
    void testSuccessfulChaseEndsMatchImmediately() {
        // First innings scored 42 runs, target is 43
        int target = gameEngine.calculateTarget(42);
        assertEquals(43, target);

        InningsState chaseState = new InningsState(2, target);
        chaseState.setTotalRuns(35); // already scored 35
        chaseState.setBallsFaced(4);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 2, 10);

        // Batter hits 10 runs -> total becomes 45, reaching 43 target
        DeliveryOutcome outcome = gameEngine.resolveDelivery(5, 10, 4, chaseState, rules);

        assertEquals(45, outcome.totalRuns());
        assertTrue(outcome.inningsCompleted());
        assertTrue(outcome.matchCompleted());
        assertEquals(MatchResultType.WON, outcome.matchResultType());
        assertEquals("TARGET_CHASED", outcome.inningsCompletionReason());
        assertTrue(outcome.matchResultSummary().contains("Chasing team won"));
    }

    @Test
    @DisplayName("Defeat during chase when all wickets fall short of target")
    void testDefeatDuringChaseAllOut() {
        int target = 50; // target 50
        InningsState chaseState = new InningsState(2, target);
        chaseState.setTotalRuns(40);
        chaseState.setWicketsLost(2);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.WICKETS, null, 3); // 3 wickets max

        // Last wicket falls
        DeliveryOutcome outcome = gameEngine.resolveDelivery(10, 8, 8, chaseState, rules);

        assertTrue(outcome.isWicket());
        assertTrue(outcome.inningsCompleted());
        assertTrue(outcome.matchCompleted());
        assertEquals(MatchResultType.LOST, outcome.matchResultType());
        assertTrue(outcome.matchResultSummary().contains("Defending team won by 9 runs"));
    }

    @Test
    @DisplayName("Tied match when innings ends with score exactly equal to target minus one")
    void testTiedMatchWhenScoresAreEqual() {
        // Target is 43 (target - 1 = 42)
        int target = 43;
        InningsState chaseState = new InningsState(2, target);
        chaseState.setTotalRuns(42); // matched first innings score
        chaseState.setWicketsLost(1);
        chaseState.setBallsFaced(5);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.OVERS, 1, 10); // 1 over match, on 5th ball

        // 6th ball (last ball): batter dismissed
        DeliveryOutcome outcome = gameEngine.resolveDelivery(6, 4, 4, chaseState, rules);

        assertTrue(outcome.isWicket());
        assertTrue(outcome.inningsCompleted());
        assertTrue(outcome.matchCompleted());
        assertEquals(MatchResultType.TIED, outcome.matchResultType());
        assertTrue(outcome.matchResultSummary().contains("Match Tied"));
    }

    @Test
    @DisplayName("Cricket notation helper formats overs and balls correctly")
    void testCricketNotationHelper() {
        assertEquals("0.0", CricketNotationHelper.toOversNotation(0));
        assertEquals("0.1", CricketNotationHelper.toOversNotation(1));
        assertEquals("0.5", CricketNotationHelper.toOversNotation(5));
        assertEquals("1.0", CricketNotationHelper.toOversNotation(6));
        assertEquals("1.1", CricketNotationHelper.toOversNotation(7));
        assertEquals("3.4", CricketNotationHelper.toOversNotation(22));
        assertEquals("20.0", CricketNotationHelper.toOversNotation(120));
        assertEquals("50.0", CricketNotationHelper.toOversNotation(300));
    }

    @Test
    @DisplayName("Deterministic opponent strategy returns predictable sequences")
    void testDeterministicOpponentStrategy() {
        DeterministicOpponentStrategy strategy = new DeterministicOpponentStrategy(List.of(3, 7, 10), 1);
        assertEquals(3, strategy.chooseNumber(1, 0, 0, null, false));
        assertEquals(7, strategy.chooseNumber(1, 0, 0, null, false));
        assertEquals(10, strategy.chooseNumber(1, 0, 0, null, false));
        assertEquals(1, strategy.chooseNumber(1, 0, 0, null, false)); // fallback
    }

    @Test
    @DisplayName("Random opponent strategy always returns integers between 1 and 10")
    void testRandomOpponentStrategyRange() {
        RandomOpponentStrategy strategy = new RandomOpponentStrategy();
        for (int i = 0; i < 100; i++) {
            int num = strategy.chooseNumber(1, 0, 0, null, false);
            assertTrue(num >= 1 && num <= 10, "Random choice must be between 1 and 10");
        }
    }

    @Test
    @DisplayName("Single-innings match completes immediately when innings 1 finishes")
    void testSingleInningsCompletesMatch() {
        InningsState state = new InningsState(1, null);
        MatchRuleConfig rules = new MatchRuleConfig(FormatType.WICKETS, null, 1, 1);

        DeliveryOutcome outcome = gameEngine.resolveDelivery(1, 7, 7, state, rules);

        assertTrue(outcome.isWicket());
        assertTrue(outcome.inningsCompleted());
        assertTrue(outcome.matchCompleted());
        assertTrue(outcome.matchResultSummary().contains("Single Innings Complete"));
    }
}
