package com.handcricket.arena.game;

import com.handcricket.arena.dto.OverSummaryDto;
import com.handcricket.arena.dto.SmartNotificationDto;
import com.handcricket.arena.entity.Delivery;
import com.handcricket.arena.entity.Innings;
import com.handcricket.arena.entity.Match;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Authoritative match-state intelligence engine:
 * - Smart contextual notifications (Last Ball of Over, Last Ball of Innings, Chase alerts)
 * - Individual batter milestones (25, 50, 75, 100, 150, 200)
 * - Completed over summaries (6 legal deliveries)
 * - Varied broadcast-style live commentary
 * - Victory classification for post-match celebrations
 */
@Component
public class MatchEventEngine {

    public static final List<Integer> MILESTONE_THRESHOLDS = List.of(25, 50, 75, 100, 150, 200);

    public List<SmartNotificationDto> computeSmartNotifications(Match match, Innings currentInnings, String viewerRole) {
        List<SmartNotificationDto> alerts = new ArrayList<>();
        if (match == null || currentInnings == null) return alerts;
        if (match.getStatus() != MatchStatus.IN_PROGRESS || currentInnings.getStatus() == InningsStatus.COMPLETED) {
            return alerts;
        }

        int ballsFaced = currentInnings.getBallsFaced();
        int wicketsLost = currentInnings.getWicketsLost();
        int maxWickets = match.getWicketsLimit() != null ? match.getWicketsLimit() : 10;
        int wicketsRemaining = Math.max(0, maxWickets - wicketsLost);
        boolean isOvers = match.getFormatType() == FormatType.OVERS && match.getOversLimit() != null;
        Integer ballsRemaining = isOvers ? Math.max(0, match.getOversLimit() * 6 - ballsFaced) : null;
        Integer target = currentInnings.getTargetRuns();
        Integer runsNeeded = target != null ? Math.max(0, target - currentInnings.getTotalRuns()) : null;

        // 1. Priority rule: Last ball of the innings strictly supersedes last ball of the over.
        if (isOvers && ballsRemaining != null && ballsRemaining == 1) {
            alerts.add(new SmartNotificationDto(
                    "LAST_BALL_OF_INNINGS",
                    "CRITICAL",
                    "FINAL BALL OF THE INNINGS!",
                    "This is your last opportunity to change the result — make it count!"
            ));
        } else if (isOvers && ballsFaced > 0 && ballsFaced % 6 == 5 && (ballsRemaining == null || ballsRemaining > 1)) {
            alerts.add(new SmartNotificationDto(
                    "LAST_BALL_OF_OVER",
                    "HIGH",
                    "FINAL BALL OF THE OVER!",
                    "One ball remaining in this over. Make it count!"
            ));
        }

        // 2. Match-point & chase contextual alerts (at most 1 secondary banner to keep UI crisp)
        if (currentInnings.getInningsNumber() == 2 && runsNeeded != null && runsNeeded == 1) {
            alerts.add(new SmartNotificationDto(
                    "ONE_RUN_NEEDED",
                    "CRITICAL",
                    "SCORES LEVEL — 1 RUN TO WIN!",
                    "One single run clinches victory — keep your nerve!"
            ));
        } else if (currentInnings.getInningsNumber() == 2 && wicketsRemaining == 1 && "BOWLING".equals(viewerRole)) {
            alerts.add(new SmartNotificationDto(
                    "ONE_WICKET_FROM_VICTORY",
                    "CRITICAL",
                    "ONE WICKET AWAY FROM VICTORY!",
                    "Match the batter's number to seal the win!"
            ));
        } else if (wicketsRemaining == 1) {
            alerts.add(new SmartNotificationDto(
                    "LAST_WICKET",
                    "CRITICAL",
                    "LAST WICKET REMAINING!",
                    "Every single delivery is survival now!"
            ));
        } else if (isOvers && ballsRemaining != null && ballsRemaining > 1 && ballsRemaining <= 6 && alerts.isEmpty()) {
            alerts.add(new SmartNotificationDto(
                    "FINAL_OVER",
                    "HIGH",
                    "FINAL OVER!",
                    ballsRemaining + " deliveries remaining in the innings!"
            ));
        } else if (wicketsRemaining == 2 && alerts.size() < 2) {
            alerts.add(new SmartNotificationDto(
                    "TWO_WICKETS_LEFT",
                    "INFO",
                    "TWO WICKETS REMAINING",
                    "Tread carefully — the bowling side is closing in."
            ));
        } else if (currentInnings.getInningsNumber() == 2 && runsNeeded != null && ballsRemaining != null && ballsRemaining > 0) {
            double crr = ballsFaced > 0 ? (currentInnings.getTotalRuns() * 6.0) / ballsFaced : 0.0;
            double rrr = (runsNeeded * 6.0) / ballsRemaining;
            if (rrr > crr + 1.5 && rrr >= 6.0 && alerts.size() < 2) {
                alerts.add(new SmartNotificationDto(
                        "RRR_CLIMBING",
                        "HIGH",
                        "REQUIRED RATE CLIMBING",
                        String.format("RRR is %.2f — big shots needed to stay in the chase!", rrr)
                ));
            }
        }

        return alerts.size() > 2 ? alerts.subList(0, 2) : alerts;
    }

    public List<Integer> detectCrossedMilestones(int runsBefore, int runsAfter) {
        if (runsAfter <= runsBefore) return List.of();
        List<Integer> crossed = new ArrayList<>();
        for (int threshold : MILESTONE_THRESHOLDS) {
            if (runsBefore < threshold && runsAfter >= threshold) {
                crossed.add(threshold);
            }
        }
        return crossed;
    }

    public String milestoneTier(int milestoneRuns) {
        return switch (milestoneRuns) {
            case 200 -> "DOUBLE_CENTURY";
            case 150 -> "DADDY_HUNDRED";
            case 100 -> "CENTURY";
            case 75 -> "SEVENTY_FIVE";
            case 50 -> "HALF_CENTURY";
            default -> "QUARTER_CENTURY";
        };
    }

    public String milestoneEventType(int milestoneRuns) {
        if (milestoneRuns == 50) return "HALF_CENTURY";
        if (milestoneRuns == 100) return "CENTURY";
        return "MILESTONE_REACHED";
    }

    public String milestoneTitle(int milestoneRuns) {
        return switch (milestoneRuns) {
            case 200 -> "DOUBLE CENTURY!";
            case 150 -> "150! DADDY INNINGS!";
            case 100 -> "CENTURY!";
            case 75 -> "FANTASTIC 75!";
            case 50 -> "HALF CENTURY!";
            case 25 -> "QUICKFIRE 25!";
            default -> milestoneRuns + " RUNS MILESTONE!";
        };
    }

    public OverSummaryDto computeCompletedOver(Match match, Innings innings) {
        if (match == null || innings == null) return null;
        if (match.getFormatType() != FormatType.OVERS || match.getOversLimit() == null) return null;
        int ballsFaced = innings.getBallsFaced();
        if (ballsFaced <= 0 || ballsFaced % 6 != 0) return null;

        List<Delivery> deliveries = innings.getDeliveries();
        if (deliveries == null || deliveries.size() < 6) return null;

        int overNumber = ballsFaced / 6;
        List<Delivery> lastSix = deliveries.subList(deliveries.size() - 6, deliveries.size());
        int runsInOver = 0;
        int wicketsInOver = 0;
        List<String> balls = new ArrayList<>(6);
        for (Delivery d : lastSix) {
            if (d.isWicket()) {
                wicketsInOver++;
                balls.add("W");
            } else {
                runsInOver += d.getRunsScored();
                balls.add(String.valueOf(d.getRunsScored()));
            }
        }
        Integer nextOver = (innings.getStatus() == InningsStatus.IN_PROGRESS && overNumber < match.getOversLimit())
                ? overNumber + 1
                : null;
        return new OverSummaryDto(overNumber, runsInOver, wicketsInOver, 6, balls, nextOver);
    }

    public String generateRichCommentary(
            int deliveryNumber,
            int batterNum,
            int bowlerNum,
            int runsScored,
            boolean isWicket,
            String batterName,
            String bowlerName,
            boolean isAiMatch,
            String aiDifficulty,
            int runsAfter,
            Integer runsNeeded,
            Integer ballsRemaining
    ) {
        int pick = Math.abs(deliveryNumber * 7 + batterNum * 3 + bowlerNum) % 3;
        if (isWicket) {
            if (runsAfter == 0) {
                return "GOLDEN DUCK! Both chose " + batterNum + " — " + bowlerName + " dismisses " + batterName + " for 0!";
            }
            return switch (pick) {
                case 0 -> "WICKET! Both picked " + batterNum + "! " + bowlerName + " shatters the stumps!";
                case 1 -> "OUT! Exact match on " + batterNum + "! Massive breakthrough by " + bowlerName + "!";
                default -> "TIMBER! " + bowlerName + " reads " + batterName + " like a book on " + batterNum + "!";
            };
        }

        String line = switch (runsScored) {
            case 1 -> switch (pick) {
                case 0 -> "Smart single rotated by " + batterName + " — keeps the scoreboard ticking.";
                case 1 -> "Crisp push into the gap for 1 run. Pressure stays on.";
                default -> "Quick single taken (" + batterNum + " vs " + bowlerNum + ").";
            };
            case 2 -> switch (pick) {
                case 0 -> "Well placed into the deep for a comfortable 2 runs!";
                case 1 -> "Lovely wristwork from " + batterName + ", races back for a brace!";
                default -> "Two runs added to the total — neat batting.";
            };
            case 3 -> switch (pick) {
                case 0 -> "Superb running! " + batterName + " converts two into three!";
                case 1 -> "Pierces the outfield — 3 runs hustled cleanly!";
                default -> "Excellent placement for three runs.";
            };
            case 4 -> switch (pick) {
                case 0 -> "FOUR! Glorious drive speeding across the turf to the boundary!";
                case 1 -> "CRACKING FOUR! " + batterName + " splits the gap with precision!";
                default -> "Boundary! Four runs racing to the cyan ropes!";
            };
            case 5 -> switch (pick) {
                case 0 -> "Five runs! Aggressive running and sharp placement by " + batterName + "!";
                case 1 -> "Unusual but effective — 5 valuable runs added!";
                default -> "Strong strike for 5 runs — " + bowlerName + " under pressure!";
            };
            case 6 -> switch (pick) {
                case 0 -> "SIX! Straight into the floodlights! Towering maximum!";
                case 1 -> "BOOM! " + batterName + " launches it clean over the ropes for 6!";
                default -> "Huge hit! Six runs sailing into the Arena stands!";
            };
            case 7 -> switch (pick) {
                case 0 -> "Seven runs! Power hitting from " + batterName + "!";
                case 1 -> "Brilliant strokeplay — 7 massive runs off the delivery!";
                default -> "Big 7 runs! The bowler guessed " + bowlerNum + " and missed!";
            };
            case 8 -> switch (pick) {
                case 0 -> "EIGHT RUNS! Explosive connection off the sweet spot!";
                case 1 -> "Carnage at the crease! " + batterName + " pockets 8 runs!";
                default -> "Monstrous 8 runs! Stadium erupting!";
            };
            case 9 -> switch (pick) {
                case 0 -> "NINE RUNS! Incredible strokeplay rocketing into the deep!";
                case 1 -> "Sensational batting! " + batterName + " hammers 9 runs!";
                default -> "Massive 9! " + bowlerName + " will want to forget that ball!";
            };
            case 10 -> switch (pick) {
                case 0 -> "MAXIMUM TEN! Out of the stadium! Absolute rocket shot!";
                case 1 -> "BLASTER 10! " + batterName + " unleashes pure chaos — ten runs!";
                default -> "UNSTOPPABLE 10! Biggest strike in HandCricket Arena!";
            };
            default -> runsScored + " runs scored by " + batterName + ".";
        };

        if (isAiMatch && aiDifficulty != null && (aiDifficulty.equalsIgnoreCase("EXPERT") || aiDifficulty.equalsIgnoreCase("LEGENDARY"))
                && Math.abs(batterNum - bowlerNum) == 1) {
            line += " (Close read from the AI!)";
        }
        if (runsNeeded != null && runsNeeded == 1 && ballsRemaining != null && ballsRemaining > 0) {
            line += " Scores are level — just 1 run needed!";
        }
        return line;
    }

    public String computeVictoryType(Match match) {
        if (match == null || match.getStatus() != MatchStatus.COMPLETED) return null;
        String summary = match.getResultSummary() != null ? match.getResultSummary().toLowerCase() : "";
        if (summary.contains("tied")) return "TIE";
        if (match.getInningsCount() == 1) return "SINGLE_INNINGS";
        if (summary.contains("forfeit")) return "FORFEIT_WIN";

        Innings inn2 = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == 2)
                .findFirst()
                .orElse(null);
        if (inn2 != null) {
            boolean isOvers = match.getFormatType() == FormatType.OVERS && match.getOversLimit() != null;
            boolean lastBall = isOvers && inn2.getBallsFaced() >= match.getOversLimit() * 6;
            if ("TARGET_CHASED".equals(inn2.getCompletionReason())) {
                return lastBall ? "LAST_BALL_WIN" : "CHASE_WIN";
            }
            if (summary.contains("wicket")) return lastBall ? "LAST_BALL_WIN" : "WICKETS_WIN";
            if (summary.contains("run")) return lastBall ? "LAST_BALL_WIN" : "RUNS_WIN";
        }
        return "RUNS_WIN";
    }
}
