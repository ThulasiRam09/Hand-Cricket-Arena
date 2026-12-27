package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "player_ai_profiles")
public class PlayerAIProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "batting_counts_json", nullable = false, columnDefinition = "TEXT")
    private String battingCountsJson = "[0,0,0,0,0,0,0,0,0,0]";

    @Column(name = "bowling_counts_json", nullable = false, columnDefinition = "TEXT")
    private String bowlingCountsJson = "[0,0,0,0,0,0,0,0,0,0]";

    @Column(name = "batting_transitions_json", nullable = false, columnDefinition = "TEXT")
    private String battingTransitionsJson = "[]";

    @Column(name = "bowling_transitions_json", nullable = false, columnDefinition = "TEXT")
    private String bowlingTransitionsJson = "[]";

    @Column(name = "recent_batting_json", nullable = false, columnDefinition = "TEXT")
    private String recentBattingJson = "[]";

    @Column(name = "recent_bowling_json", nullable = false, columnDefinition = "TEXT")
    private String recentBowlingJson = "[]";

    @Column(name = "situational_counts_json", nullable = false, columnDefinition = "TEXT")
    private String situationalCountsJson = "{}";

    @Column(name = "total_ai_predictions", nullable = false)
    private int totalAiPredictions = 0;

    @Column(name = "correct_ai_predictions", nullable = false)
    private int correctAiPredictions = 0;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public PlayerAIProfile() {}

    public PlayerAIProfile(User user) {
        this.user = user;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getBattingCountsJson() { return battingCountsJson; }
    public void setBattingCountsJson(String battingCountsJson) { this.battingCountsJson = battingCountsJson; }

    public String getBowlingCountsJson() { return bowlingCountsJson; }
    public void setBowlingCountsJson(String bowlingCountsJson) { this.bowlingCountsJson = bowlingCountsJson; }

    public String getBattingTransitionsJson() { return battingTransitionsJson; }
    public void setBattingTransitionsJson(String battingTransitionsJson) { this.battingTransitionsJson = battingTransitionsJson; }

    public String getBowlingTransitionsJson() { return bowlingTransitionsJson; }
    public void setBowlingTransitionsJson(String bowlingTransitionsJson) { this.bowlingTransitionsJson = bowlingTransitionsJson; }

    public String getRecentBattingJson() { return recentBattingJson; }
    public void setRecentBattingJson(String recentBattingJson) { this.recentBattingJson = recentBattingJson; }

    public String getRecentBowlingJson() { return recentBowlingJson; }
    public void setRecentBowlingJson(String recentBowlingJson) { this.recentBowlingJson = recentBowlingJson; }

    public String getSituationalCountsJson() { return situationalCountsJson; }
    public void setSituationalCountsJson(String situationalCountsJson) { this.situationalCountsJson = situationalCountsJson; }

    public int getTotalAiPredictions() { return totalAiPredictions; }
    public void setTotalAiPredictions(int totalAiPredictions) { this.totalAiPredictions = totalAiPredictions; }

    public int getCorrectAiPredictions() { return correctAiPredictions; }
    public void setCorrectAiPredictions(int correctAiPredictions) { this.correctAiPredictions = correctAiPredictions; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
