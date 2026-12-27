package com.handcricket.arena.controller;

import com.handcricket.arena.entity.*;
import com.handcricket.arena.game.MatchResultType;
import com.handcricket.arena.game.MatchStatus;
import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.AchievementService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api")
public class StatisticsController {

    private final PlayerStatisticsRepository statsRepository;
    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final AchievementService achievementService;

    public StatisticsController(
            PlayerStatisticsRepository statsRepository,
            UserRepository userRepository,
            MatchRepository matchRepository,
            AchievementService achievementService
    ) {
        this.statsRepository = statsRepository;
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
        this.achievementService = achievementService;
    }

    @GetMapping("/statistics/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyStatistics(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Long userId = principal.getId();
        User user = userRepository.findById(userId).orElseThrow();
        PlayerStatistics stats = statsRepository.findByUserId(userId).orElseGet(() -> new PlayerStatistics(user));

        List<Match> recentMatches = matchRepository.findByUserId(
                userId, PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).getContent();

        // Phase-wise run rate (CRICKAID-inspired Powerplay / Middle / Death breakdown)
        int[] phaseRuns = new int[3];
        int[] phaseBalls = new int[3];
        int[] numberRuns = new int[10];
        int[] numberPicks = new int[10];
        int[] numberOuts = new int[10];
        List<Map<String, Object>> last10Form = new ArrayList<>();

        for (Match m : recentMatches) {
            MatchPlayer me = m.getPlayers().stream()
                    .filter(p -> p.getUser() != null && userId.equals(p.getUser().getId()))
                    .findFirst().orElse(null);

            if (m.getStatus() == MatchStatus.COMPLETED && me != null && last10Form.size() < 10) {
                Map<String, Object> f = new LinkedHashMap<>();
                f.put("matchId", m.getId());
                f.put("score", me.getFinalScore());
                f.put("wicketsLost", me.getWicketsLost());
                f.put("result", me.getResult() != null ? me.getResult().name() : "TIED");
                f.put("mode", m.getMatchMode().name());
                last10Form.add(f);
            }

            if (me == null) continue;
            for (Innings inn : m.getInnings()) {
                if (inn.getBattingPlayer() != null && me.getId().equals(inn.getBattingPlayer().getId())) {
                    List<Delivery> deliveries = inn.getDeliveries();
                    int total = Math.max(1, deliveries.size());
                    for (int i = 0; i < deliveries.size(); i++) {
                        Delivery d = deliveries.get(i);
                        double pct = (double) i / total;
                        int phase = pct < 0.34 ? 0 : (pct < 0.72 ? 1 : 2);
                        phaseRuns[phase] += d.getRunsScored();
                        phaseBalls[phase]++;

                        int idx = d.getBatterNumber() - 1;
                        if (idx >= 0 && idx < 10) {
                            numberPicks[idx]++;
                            numberRuns[idx] += d.getRunsScored();
                            if (d.isWicket()) numberOuts[idx]++;
                        }
                    }
                }
            }
        }

        List<Map<String, Object>> phaseBreakdown = List.of(
                phaseRow("Powerplay", phaseRuns[0], phaseBalls[0], "#3B82F6"),
                phaseRow("Middle", phaseRuns[1], phaseBalls[1], "#F59E0B"),
                phaseRow("Death", phaseRuns[2], phaseBalls[2], "#10B981")
        );

        List<Map<String, Object>> numberHeatmap = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            Map<String, Object> cell = new LinkedHashMap<>();
            cell.put("number", i + 1);
            cell.put("picks", numberPicks[i]);
            cell.put("runs", numberRuns[i]);
            cell.put("outs", numberOuts[i]);
            cell.put("strikeRate", numberPicks[i] > 0 ? Math.round((numberRuns[i] * 1000.0) / numberPicks[i]) / 10.0 : 0.0);
            numberHeatmap.add(cell);
        }

        double avgScore = stats.getMatchesPlayed() > 0
                ? Math.round((stats.getTotalRuns() * 10.0) / stats.getMatchesPlayed()) / 10.0
                : 0.0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("username", user.getUsername());
        res.put("displayName", user.getDisplayName());
        res.put("avatarUrl", user.getAvatarUrl());
        res.put("matchesPlayed", stats.getMatchesPlayed());
        res.put("matchesWon", stats.getMatchesWon());
        res.put("matchesLost", stats.getMatchesLost());
        res.put("matchesTied", stats.getMatchesTied());
        res.put("winPercentage", stats.getWinPercentage());
        res.put("totalRuns", stats.getTotalRuns());
        res.put("totalWickets", stats.getTotalWickets());
        res.put("highestScore", stats.getHighestScore());
        res.put("averageScore", avgScore);
        res.put("strikeRate", stats.getStrikeRate());
        res.put("ballsFaced", stats.getBallsFaced());
        res.put("currentWinStreak", stats.getCurrentWinStreak());
        res.put("longestWinStreak", stats.getLongestWinStreak());
        res.put("fifties", stats.getFifties());
        res.put("centuries", stats.getCenturies());
        res.put("daddyHundreds", stats.getDaddyHundreds());
        res.put("doubleCenturies", stats.getDoubleCenturies());
        res.put("ducks", stats.getDucks());
        res.put("aiMatchesPlayed", stats.getAiMatchesPlayed());
        res.put("aiMatchesWon", stats.getAiMatchesWon());
        res.put("friendMatchesPlayed", stats.getFriendMatchesPlayed());
        res.put("friendMatchesWon", stats.getFriendMatchesWon());
        res.put("favoriteMode", stats.getFavoriteMode());
        res.put("phaseBreakdown", phaseBreakdown);
        res.put("last10Form", last10Form);
        res.put("numberHeatmap", numberHeatmap);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/achievements")
    public ResponseEntity<?> getAchievements(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(achievementService.getAchievementsForUser(principal.getId()));
    }

    private Map<String, Object> phaseRow(String label, int runs, int balls, String color) {
        double runRate = balls > 0 ? Math.round(((runs * 6.0) / balls) * 100.0) / 100.0 : 0.0;
        double strikeRate = balls > 0 ? Math.round((runs * 1000.0) / balls) / 10.0 : 0.0;
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("phase", label);
        m.put("runs", runs);
        m.put("balls", balls);
        m.put("runRate", runRate);
        m.put("strikeRate", strikeRate);
        m.put("color", color);
        return m;
    }
}
