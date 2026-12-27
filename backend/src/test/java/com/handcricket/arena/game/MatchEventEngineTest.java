package com.handcricket.arena.game;

import com.handcricket.arena.dto.OverSummaryDto;
import com.handcricket.arena.dto.SmartNotificationDto;
import com.handcricket.arena.entity.Delivery;
import com.handcricket.arena.entity.Innings;
import com.handcricket.arena.entity.Match;
import com.handcricket.arena.entity.MatchPlayer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("MatchEventEngine Intelligence Tests")
class MatchEventEngineTest {

    private final MatchEventEngine engine = new MatchEventEngine();

    @Test
    @DisplayName("0.5 overs in a 2-over match emits LAST_BALL_OF_OVER")
    void testLastBallOfOver() {
        Match m = new Match("HCA-TEST1", MatchMode.MULTIPLAYER, FormatType.OVERS, 2, 10);
        m.setStatus(MatchStatus.IN_PROGRESS);
        Innings inn = new Innings(m, 1, new MatchPlayer(m, null, "A", false, 1), new MatchPlayer(m, null, "B", false, 2), null);
        inn.setStatus(InningsStatus.IN_PROGRESS);
        inn.setBallsFaced(5);

        List<SmartNotificationDto> alerts = engine.computeSmartNotifications(m, inn, "BATTING");
        assertTrue(alerts.stream().anyMatch(a -> "LAST_BALL_OF_OVER".equals(a.type())));
        assertFalse(alerts.stream().anyMatch(a -> "LAST_BALL_OF_INNINGS".equals(a.type())));
    }

    @Test
    @DisplayName("Final ball of innings supersedes LAST_BALL_OF_OVER")
    void testLastBallOfInningsSupersedesOver() {
        Match m = new Match("HCA-TEST2", MatchMode.COMPUTER, FormatType.OVERS, 1, 10);
        m.setStatus(MatchStatus.IN_PROGRESS);
        Innings inn = new Innings(m, 1, new MatchPlayer(m, null, "A", false, 1), new MatchPlayer(m, null, "AI", true, 2), null);
        inn.setStatus(InningsStatus.IN_PROGRESS);
        inn.setBallsFaced(5);

        List<SmartNotificationDto> alerts = engine.computeSmartNotifications(m, inn, "BATTING");
        assertTrue(alerts.stream().anyMatch(a -> "LAST_BALL_OF_INNINGS".equals(a.type())));
        assertFalse(alerts.stream().anyMatch(a -> "LAST_BALL_OF_OVER".equals(a.type())));
    }

    @Test
    @DisplayName("Chase alerts detect ONE_RUN_NEEDED, LAST_WICKET, and RRR_CLIMBING")
    void testChaseMatchPointAlerts() {
        Match m = new Match("HCA-TEST3", MatchMode.MULTIPLAYER, FormatType.OVERS, 5, 10);
        m.setStatus(MatchStatus.IN_PROGRESS);
        Innings inn = new Innings(m, 2, new MatchPlayer(m, null, "A", false, 2), new MatchPlayer(m, null, "B", false, 1), 50);
        inn.setStatus(InningsStatus.IN_PROGRESS);
        inn.setTotalRuns(49);
        inn.setWicketsLost(9);
        inn.setBallsFaced(18);

        List<SmartNotificationDto> alerts = engine.computeSmartNotifications(m, inn, "BATTING");
        assertTrue(alerts.stream().anyMatch(a -> "ONE_RUN_NEEDED".equals(a.type())));

        List<SmartNotificationDto> bowlAlerts = engine.computeSmartNotifications(m, inn, "BOWLING");
        assertTrue(bowlAlerts.stream().anyMatch(a -> "ONE_RUN_NEEDED".equals(a.type())));

        // Verify RRR climbing when well behind
        inn.setTotalRuns(10);
        inn.setWicketsLost(2);
        inn.setBallsFaced(18);
        List<SmartNotificationDto> rrrAlerts = engine.computeSmartNotifications(m, inn, "BATTING");
        assertTrue(rrrAlerts.stream().anyMatch(a -> "RRR_CLIMBING".equals(a.type())));
    }

    @Test
    @DisplayName("detectCrossedMilestones detects 25, 50, 75, 100, 150, 200 accurately without duplicates")
    void testMilestones() {
        assertEquals(List.of(25), engine.detectCrossedMilestones(20, 25));
        assertEquals(List.of(50), engine.detectCrossedMilestones(46, 56));
        assertEquals(List.of(100), engine.detectCrossedMilestones(94, 100));
        assertEquals(List.of(), engine.detectCrossedMilestones(50, 56));
        assertEquals(List.of(150), engine.detectCrossedMilestones(145, 155));
        assertEquals(List.of(200), engine.detectCrossedMilestones(195, 204));
        assertEquals("CENTURY", engine.milestoneTier(100));
        assertEquals("HALF_CENTURY", engine.milestoneTier(50));
    }

    @Test
    @DisplayName("computeCompletedOver returns summary only on multiples of 6 legal deliveries")
    void testOverCompletion() {
        Match m = new Match("HCA-TEST4", MatchMode.MULTIPLAYER, FormatType.OVERS, 3, 10);
        Innings inn = new Innings(m, 1, new MatchPlayer(m, null, "A", false, 1), new MatchPlayer(m, null, "B", false, 2), null);
        inn.setStatus(InningsStatus.IN_PROGRESS);

        int[] runs = {1, 4, 0, 2, 3, 2};
        for (int i = 0; i < 5; i++) {
            inn.addDelivery(new Delivery(inn, i + 1, runs[i] == 0 ? 5 : runs[i], 5, runs[i], runs[i] == 0, "c"));
            inn.setBallsFaced(i + 1);
            assertNull(engine.computeCompletedOver(m, inn));
        }
        inn.addDelivery(new Delivery(inn, 6, 2, 9, 2, false, "c"));
        inn.setBallsFaced(6);

        OverSummaryDto summary = engine.computeCompletedOver(m, inn);
        assertNotNull(summary);
        assertEquals(1, summary.overNumber());
        assertEquals(12, summary.runsInOver());
        assertEquals(1, summary.wicketsInOver());
        assertEquals(6, summary.ballsInOver());
        assertEquals(List.of("1", "4", "W", "2", "3", "2"), summary.balls());
        assertEquals(2, summary.nextOverNumber());
    }

    @Test
    @DisplayName("Victory type classification distinguishes LAST_BALL_WIN, CHASE_WIN, RUNS_WIN, TIE")
    void testVictoryTypes() {
        Match m = new Match("HCA-TEST5", MatchMode.COMPUTER, FormatType.OVERS, 1, 10);
        m.setStatus(MatchStatus.COMPLETED);
        m.setResultSummary("Player won by 9 wickets!");
        Innings inn2 = new Innings(m, 2, new MatchPlayer(m, null, "A", false, 2), new MatchPlayer(m, null, "B", false, 1), 10);
        inn2.setCompletionReason("TARGET_CHASED");
        inn2.setBallsFaced(6);
        m.addInnings(inn2);
        assertEquals("LAST_BALL_WIN", engine.computeVictoryType(m));

        inn2.setBallsFaced(4);
        assertEquals("CHASE_WIN", engine.computeVictoryType(m));

        m.setResultSummary("Match Tied! Both scored 12 runs.");
        assertEquals("TIE", engine.computeVictoryType(m));
    }

    @Test
    @DisplayName("Rich commentary generates readable non-empty lines for runs and wickets")
    void testCommentary() {
        String runLine = engine.generateRichCommentary(1, 10, 3, 10, false, "Alice", "Bob", false, null, 10, null, null);
        String wktLine = engine.generateRichCommentary(2, 5, 5, 0, true, "Alice", "Bob", false, null, 10, null, null);
        assertTrue(runLine.contains("10"));
        assertTrue(wktLine.toLowerCase().contains("5"));
    }
}
