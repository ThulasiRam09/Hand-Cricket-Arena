package com.handcricket.arena.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.entity.AITrainingHistory;
import com.handcricket.arena.entity.Match;
import com.handcricket.arena.entity.PlayerAIProfile;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.repository.AITrainingHistoryRepository;
import com.handcricket.arena.repository.PlayerAIProfileRepository;
import com.handcricket.arena.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class AIProfileService {

    private static final Logger log = LoggerFactory.getLogger(AIProfileService.class);

    private final PlayerAIProfileRepository profileRepository;
    private final AITrainingHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final FrequencyPredictionStrategy frequencyStrategy;
    private final AdaptivePredictionStrategy adaptiveStrategy;
    private final ContextAwarePredictionStrategy contextAwareStrategy;
    private final ObjectMapper objectMapper;

    public AIProfileService(
            PlayerAIProfileRepository profileRepository,
            AITrainingHistoryRepository historyRepository,
            UserRepository userRepository,
            FrequencyPredictionStrategy frequencyStrategy,
            AdaptivePredictionStrategy adaptiveStrategy,
            ContextAwarePredictionStrategy contextAwareStrategy,
            ObjectMapper objectMapper
    ) {
        this.profileRepository = profileRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.frequencyStrategy = frequencyStrategy;
        this.adaptiveStrategy = adaptiveStrategy;
        this.contextAwareStrategy = contextAwareStrategy;
        this.objectMapper = objectMapper;
    }

    public AIPredictionStrategy selectStrategy(AIDifficulty difficulty) {
        return switch (difficulty) {
            case BEGINNER, INTERMEDIATE -> frequencyStrategy;
            case ADVANCED -> adaptiveStrategy;
            case EXPERT, LEGENDARY -> contextAwareStrategy;
        };
    }

    @Transactional(readOnly = true)
    public AIPredictionResult predictMove(Long userId, AIContext context) {
        PlayerAIProfileState state = (userId != null)
                ? loadState(userId)
                : new PlayerAIProfileState();
        AIPredictionStrategy strategy = selectStrategy(context.difficulty());
        return strategy.predict(state, context);
    }

    @Transactional
    public void recordOutcome(Long userId, Match match, AIContext context, int actualUserNumber, AIPredictionResult prediction) {
        if (match == null) return;
        User user = (userId != null) ? userRepository.findById(userId).orElse(null) : null;
        boolean userWasBatting = !context.aiIsBatting();
        boolean predictionCorrect = (prediction.predictedUserNumber() == actualUserNumber);

        AITrainingHistory hist = new AITrainingHistory(
                user,
                match,
                context.difficulty().name(),
                context.inningsNumber(),
                context.ballsFaced() + 1,
                userWasBatting ? "BATTING" : "BOWLING",
                actualUserNumber,
                prediction.predictedUserNumber(),
                prediction.chosenNumber(),
                predictionCorrect,
                prediction.confidence()
        );
        historyRepository.save(hist);

        if (user == null) return;

        PlayerAIProfile entity = profileRepository.findByUserId(userId)
                .orElseGet(() -> new PlayerAIProfile(user));
        PlayerAIProfileState state = deserialize(entity);
        state.recordObservation(userWasBatting, actualUserNumber, context.lastUserNumber(), context.situationBucket());
        state.setTotalAiPredictions(state.getTotalAiPredictions() + 1);
        if (predictionCorrect) {
            state.setCorrectAiPredictions(state.getCorrectAiPredictions() + 1);
        }
        serializeInto(state, entity);
        entity.setUpdatedAt(Instant.now());
        profileRepository.save(entity);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProfileSummary(Long userId) {
        PlayerAIProfileState state = loadState(userId);
        int totalBat = state.totalObservations(true);
        int totalBowl = state.totalObservations(false);
        double accuracy = state.getTotalAiPredictions() > 0
                ? Math.round((state.getCorrectAiPredictions() * 1000.0) / state.getTotalAiPredictions()) / 10.0
                : 0.0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("totalObservations", totalBat + totalBowl);
        res.put("totalBattingSamples", totalBat);
        res.put("totalBowlingSamples", totalBowl);
        res.put("totalAiPredictions", state.getTotalAiPredictions());
        res.put("correctAiPredictions", state.getCorrectAiPredictions());
        res.put("aiPredictionAccuracy", accuracy);
        res.put("battingDistribution", state.getBattingCounts());
        res.put("bowlingDistribution", state.getBowlingCounts());
        res.put("recentBatting", state.getRecentBatting());
        res.put("recentBowling", state.getRecentBowling());
        res.put("mostSelectedBatting", findExtreme(state.getBattingCounts(), true));
        res.put("leastSelectedBatting", findExtreme(state.getBattingCounts(), false));
        res.put("mostSelectedBowling", findExtreme(state.getBowlingCounts(), true));
        res.put("leastSelectedBowling", findExtreme(state.getBowlingCounts(), false));
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getInsights(Long userId) {
        PlayerAIProfileState state = loadState(userId);
        Map<String, Object> summary = getProfileSummary(userId);
        List<AITrainingHistory> recentHistory = historyRepository.findTop200ByUserIdOrderByCreatedAtDesc(userId);

        // Difficulty breakdown
        Map<String, Map<String, Object>> byDifficulty = new LinkedHashMap<>();
        for (AIDifficulty diff : AIDifficulty.values()) {
            long total = recentHistory.stream().filter(h -> diff.name().equalsIgnoreCase(h.getDifficulty())).count();
            long correct = recentHistory.stream().filter(h -> diff.name().equalsIgnoreCase(h.getDifficulty()) && h.isPredictionCorrect()).count();
            double acc = total > 0 ? Math.round((correct * 1000.0) / total) / 10.0 : 0.0;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("difficulty", diff.name());
            row.put("label", diff.getLabel());
            row.put("accentColor", diff.getAccentColor());
            row.put("deliveries", total);
            row.put("correctPredictions", correct);
            row.put("accuracy", acc);
            byDifficulty.put(diff.name(), row);
        }

        // Top predictable transition patterns
        List<Map<String, Object>> patterns = detectPatterns(state);

        // Batting & bowling number matrix (1..10) for heatmap visualization
        List<Map<String, Object>> numberMatrix = new ArrayList<>();
        int totalBat = Math.max(1, state.totalObservations(true));
        int totalBowl = Math.max(1, state.totalObservations(false));
        for (int i = 0; i < 10; i++) {
            int batCount = state.getBattingCounts()[i];
            int bowlCount = state.getBowlingCounts()[i];
            int num = i + 1;
            long batTimes = recentHistory.stream().filter(h -> "BATTING".equals(h.getUserRole()) && h.getUserChoice() == num).count();
            long batCaught = recentHistory.stream().filter(h -> "BATTING".equals(h.getUserRole()) && h.getUserChoice() == num && h.isPredictionCorrect()).count();
            double riskPct = batTimes > 0 ? Math.round((batCaught * 1000.0) / batTimes) / 10.0 : 0.0;
            Map<String, Object> cell = new LinkedHashMap<>();
            cell.put("number", num);
            cell.put("battingCount", batCount);
            cell.put("battingSharePct", Math.round((batCount * 1000.0) / totalBat) / 10.0);
            cell.put("bowlingCount", bowlCount);
            cell.put("bowlingSharePct", Math.round((bowlCount * 1000.0) / totalBowl) / 10.0);
            cell.put("aiReadRiskPct", riskPct);
            numberMatrix.add(cell);
        }

        // Build actionable coaching suggestions
        List<String> suggestions = buildSuggestions(state, summary, patterns);

        Map<String, Object> res = new LinkedHashMap<>(summary);
        res.put("difficultyBreakdown", new ArrayList<>(byDifficulty.values()));
        res.put("predictablePatterns", patterns);
        res.put("numberMatrix", numberMatrix);
        res.put("suggestions", suggestions);
        res.put("recentConfidenceTrend", recentHistory.stream().limit(20).map(h -> {
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("delivery", h.getDeliveryNumber());
            pt.put("confidence", Math.round(h.getConfidenceScore() * 1000.0) / 10.0);
            pt.put("correct", h.isPredictionCorrect());
            pt.put("role", h.getUserRole());
            return pt;
        }).toList());
        return res;
    }

    private List<Map<String, Object>> detectPatterns(PlayerAIProfileState state) {
        List<Map<String, Object>> list = new ArrayList<>();
        int[][] trans = state.getBattingTransitions();
        for (int from = 0; from < 10; from++) {
            int rowSum = 0;
            for (int to = 0; to < 10; to++) rowSum += trans[from][to];
            if (rowSum < 2) continue;
            int bestTo = 0;
            for (int to = 1; to < 10; to++) {
                if (trans[from][to] > trans[from][bestTo]) bestTo = to;
            }
            double pct = (trans[from][bestTo] * 100.0) / rowSum;
            if (pct >= 30.0) {
                Map<String, Object> p = new LinkedHashMap<>();
                p.put("pattern", (from + 1) + " → " + (bestTo + 1));
                p.put("description", "After batting " + (from + 1) + ", you choose " + (bestTo + 1) + " " + Math.round(pct) + "% of the time.");
                p.put("probabilityPct", Math.round(pct * 10.0) / 10.0);
                p.put("occurrences", trans[from][bestTo]);
                list.add(p);
            }
        }
        list.sort((a, b) -> Double.compare((Double) b.get("probabilityPct"), (Double) a.get("probabilityPct")));
        return list.stream().limit(5).toList();
    }

    private List<String> buildSuggestions(PlayerAIProfileState state, Map<String, Object> summary, List<Map<String, Object>> patterns) {
        List<String> tips = new ArrayList<>();
        int total = (int) summary.getOrDefault("totalObservations", 0);
        if (total < 10) {
            tips.add("Play more matches against the Adaptive AI so it can map your tendencies and deliver personalized insights.");
            tips.add("Mix low numbers (1–3) with boundary shots (6, 10) early to keep your entropy high.");
            return tips;
        }
        Integer favBat = (Integer) summary.get("mostSelectedBatting");
        if (favBat != null) {
            int favCount = state.getBattingCounts()[favBat - 1];
            double pct = (favCount * 100.0) / Math.max(1, state.totalObservations(true));
            if (pct >= 20.0) {
                tips.add("Your top batting pick is " + favBat + " (" + Math.round(pct) + "% share). Expert & Legendary AI will target it — blend in decoy numbers!");
            }
        }
        if (!patterns.isEmpty()) {
            tips.add("Detected sequence bias (" + patterns.get(0).get("pattern") + "). Break this habit after playing " + patterns.get(0).get("pattern").toString().split(" ")[0] + ".");
        }
        double acc = (double) summary.getOrDefault("aiPredictionAccuracy", 0.0);
        if (acc >= 20.0) {
            tips.add("The AI accurately predicted " + acc + "% of your moves (random baseline is 10%). Try alternating parity (odd/even) unpredictably.");
        } else {
            tips.add("Great deception! The AI is only reading " + acc + "% of your moves. Challenge Expert or Legendary tier to test your nerve.");
        }
        return tips;
    }

    private Integer findExtreme(int[] counts, boolean max) {
        int total = 0;
        for (int c : counts) total += c;
        if (total == 0) return null;
        int bestIdx = 0;
        for (int i = 1; i < counts.length; i++) {
            if (max ? counts[i] > counts[bestIdx] : counts[i] < counts[bestIdx]) {
                bestIdx = i;
            }
        }
        return bestIdx + 1;
    }

    private PlayerAIProfileState loadState(Long userId) {
        if (userId == null) return new PlayerAIProfileState();
        return profileRepository.findByUserId(userId)
                .map(this::deserialize)
                .orElseGet(PlayerAIProfileState::new);
    }

    private PlayerAIProfileState deserialize(PlayerAIProfile entity) {
        PlayerAIProfileState state = new PlayerAIProfileState();
        try {
            state.setBattingCounts(objectMapper.readValue(entity.getBattingCountsJson(), int[].class));
            state.setBowlingCounts(objectMapper.readValue(entity.getBowlingCountsJson(), int[].class));
            if (entity.getBattingTransitionsJson() != null && entity.getBattingTransitionsJson().length() > 4) {
                state.setBattingTransitions(objectMapper.readValue(entity.getBattingTransitionsJson(), int[][].class));
            }
            if (entity.getBowlingTransitionsJson() != null && entity.getBowlingTransitionsJson().length() > 4) {
                state.setBowlingTransitions(objectMapper.readValue(entity.getBowlingTransitionsJson(), int[][].class));
            }
            state.setRecentBatting(objectMapper.readValue(entity.getRecentBattingJson(), new TypeReference<>() {}));
            state.setRecentBowling(objectMapper.readValue(entity.getRecentBowlingJson(), new TypeReference<>() {}));
            state.setSituationalCounts(objectMapper.readValue(entity.getSituationalCountsJson(), new TypeReference<>() {}));
            state.setTotalAiPredictions(entity.getTotalAiPredictions());
            state.setCorrectAiPredictions(entity.getCorrectAiPredictions());
        } catch (Exception ex) {
            log.warn("Failed to deserialize AI profile for userId={}, starting fresh: {}",
                    entity.getUser() != null ? entity.getUser().getId() : null, ex.getMessage());
        }
        state.ensureTransitions();
        return state;
    }

    private void serializeInto(PlayerAIProfileState state, PlayerAIProfile entity) {
        try {
            entity.setBattingCountsJson(objectMapper.writeValueAsString(state.getBattingCounts()));
            entity.setBowlingCountsJson(objectMapper.writeValueAsString(state.getBowlingCounts()));
            entity.setBattingTransitionsJson(objectMapper.writeValueAsString(state.getBattingTransitions()));
            entity.setBowlingTransitionsJson(objectMapper.writeValueAsString(state.getBowlingTransitions()));
            entity.setRecentBattingJson(objectMapper.writeValueAsString(state.getRecentBatting()));
            entity.setRecentBowlingJson(objectMapper.writeValueAsString(state.getRecentBowling()));
            entity.setSituationalCountsJson(objectMapper.writeValueAsString(state.getSituationalCounts()));
            entity.setTotalAiPredictions(state.getTotalAiPredictions());
            entity.setCorrectAiPredictions(state.getCorrectAiPredictions());
        } catch (Exception ex) {
            log.error("Failed to serialize AI profile: {}", ex.getMessage());
        }
    }
}
