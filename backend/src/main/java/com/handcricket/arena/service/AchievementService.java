package com.handcricket.arena.service;

import com.handcricket.arena.ai.AIDifficulty;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.repository.AchievementRepository;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserAchievementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class AchievementService {

    private final AchievementRepository achievementRepository;
    private final UserAchievementRepository userAchievementRepository;
    private final PlayerStatisticsRepository statsRepository;

    public AchievementService(
            AchievementRepository achievementRepository,
            UserAchievementRepository userAchievementRepository,
            PlayerStatisticsRepository statsRepository
    ) {
        this.achievementRepository = achievementRepository;
        this.userAchievementRepository = userAchievementRepository;
        this.statsRepository = statsRepository;
    }

    @Transactional
    public List<String> evaluateAfterMatch(User user, PlayerStatistics stats, int matchRuns, int matchWicketsTaken,
                                             boolean won, boolean isAiMatch, String aiDifficulty) {
        if (user == null || stats == null) return List.of();
        List<String> newlyUnlocked = new ArrayList<>();

        if (stats.getMatchesPlayed() >= 1) {
            unlockIfNew(user, "FIRST_MATCH", newlyUnlocked);
        }
        if (stats.getMatchesWon() >= 1) {
            unlockIfNew(user, "FIRST_VICTORY", newlyUnlocked);
        }
        if (stats.getCurrentWinStreak() >= 3 || stats.getLongestWinStreak() >= 3) {
            unlockIfNew(user, "HAT_TRICK_WINS", newlyUnlocked);
        }
        if (matchWicketsTaken >= 3) {
            unlockIfNew(user, "PERFECT_PREDICTION", newlyUnlocked);
        }
        if (stats.getTotalRuns() >= 500) {
            unlockIfNew(user, "RUN_MACHINE", newlyUnlocked);
        }
        if (stats.getTotalWickets() >= 25) {
            unlockIfNew(user, "WICKET_HUNTER", newlyUnlocked);
        }
        if (won && isAiMatch && AIDifficulty.LEGENDARY.name().equalsIgnoreCase(aiDifficulty)) {
            unlockIfNew(user, "LEGENDARY_CHALLENGER", newlyUnlocked);
        }
        if (matchRuns >= 50) {
            unlockIfNew(user, "HALF_CENTURION", newlyUnlocked);
        }
        if (matchRuns >= 100) {
            unlockIfNew(user, "CENTURION", newlyUnlocked);
        }

        return newlyUnlocked;
    }

    private void unlockIfNew(User user, String code, List<String> newlyUnlocked) {
        if (userAchievementRepository.existsByUserIdAndAchievementCode(user.getId(), code)) {
            return;
        }
        achievementRepository.findByCode(code).ifPresent(ach -> {
            userAchievementRepository.save(new UserAchievement(user, ach));
            newlyUnlocked.add(code);
        });
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAchievementsForUser(Long userId) {
        List<Achievement> all = achievementRepository.findAll();
        Map<String, UserAchievement> unlockedMap = new HashMap<>();
        for (UserAchievement ua : userAchievementRepository.findByUserId(userId)) {
            unlockedMap.put(ua.getAchievement().getCode(), ua);
        }
        PlayerStatistics stats = statsRepository.findByUserId(userId).orElse(null);

        return all.stream().map(a -> {
            UserAchievement ua = unlockedMap.get(a.getCode());
            int progress = computeProgress(a.getCode(), stats, ua != null);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("code", a.getCode());
            m.put("name", a.getName());
            m.put("description", a.getDescription());
            m.put("icon", a.getIcon());
            m.put("category", a.getCategory());
            m.put("threshold", a.getThresholdValue());
            m.put("progress", Math.min(a.getThresholdValue(), progress));
            m.put("unlocked", ua != null);
            m.put("unlockedAt", ua != null ? ua.getUnlockedAt() : null);
            return m;
        }).toList();
    }

    private int computeProgress(String code, PlayerStatistics stats, boolean unlocked) {
        if (unlocked) return Integer.MAX_VALUE;
        if (stats == null) return 0;
        return switch (code) {
            case "FIRST_MATCH" -> stats.getMatchesPlayed();
            case "FIRST_VICTORY" -> stats.getMatchesWon();
            case "HAT_TRICK_WINS" -> stats.getLongestWinStreak();
            case "RUN_MACHINE" -> stats.getTotalRuns();
            case "WICKET_HUNTER" -> stats.getTotalWickets();
            case "HALF_CENTURION", "CENTURION" -> stats.getHighestScore();
            default -> 0;
        };
    }
}
