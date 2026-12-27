package com.handcricket.arena.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "player_statistics")
public class PlayerStatistics {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "matches_played", nullable = false)
    private int matchesPlayed = 0;

    @Column(name = "matches_won", nullable = false)
    private int matchesWon = 0;

    @Column(name = "matches_lost", nullable = false)
    private int matchesLost = 0;

    @Column(name = "matches_tied", nullable = false)
    private int matchesTied = 0;

    @Column(name = "highest_score", nullable = false)
    private int highestScore = 0;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns = 0;

    @Column(name = "total_wickets", nullable = false)
    private int totalWickets = 0;

    @Column(name = "balls_faced", nullable = false)
    private int ballsFaced = 0;

    @Column(name = "fifties", nullable = false)
    private int fifties = 0;

    @Column(name = "centuries", nullable = false)
    private int centuries = 0;

    @Column(name = "daddy_hundreds", nullable = false)
    private int daddyHundreds = 0;

    @Column(name = "double_centuries", nullable = false)
    private int doubleCenturies = 0;

    @Column(name = "ducks", nullable = false)
    private int ducks = 0;

    @Column(name = "current_win_streak", nullable = false)
    private int currentWinStreak = 0;

    @Column(name = "longest_win_streak", nullable = false)
    private int longestWinStreak = 0;

    @Column(name = "ai_matches_played", nullable = false)
    private int aiMatchesPlayed = 0;

    @Column(name = "ai_matches_won", nullable = false)
    private int aiMatchesWon = 0;

    @Column(name = "friend_matches_played", nullable = false)
    private int friendMatchesPlayed = 0;

    @Column(name = "friend_matches_won", nullable = false)
    private int friendMatchesWon = 0;

    @Column(name = "favorite_mode", length = 30)
    private String favoriteMode;

    public PlayerStatistics() {
    }

    public PlayerStatistics(User user) {
        this.user = user;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public int getMatchesPlayed() { return matchesPlayed; }
    public void setMatchesPlayed(int matchesPlayed) { this.matchesPlayed = matchesPlayed; }

    public int getMatchesWon() { return matchesWon; }
    public void setMatchesWon(int matchesWon) { this.matchesWon = matchesWon; }

    public int getMatchesLost() { return matchesLost; }
    public void setMatchesLost(int matchesLost) { this.matchesLost = matchesLost; }

    public int getMatchesTied() { return matchesTied; }
    public void setMatchesTied(int matchesTied) { this.matchesTied = matchesTied; }

    public int getHighestScore() { return highestScore; }
    public void setHighestScore(int highestScore) { this.highestScore = highestScore; }

    public int getTotalRuns() { return totalRuns; }
    public void setTotalRuns(int totalRuns) { this.totalRuns = totalRuns; }

    public int getTotalWickets() { return totalWickets; }
    public void setTotalWickets(int totalWickets) { this.totalWickets = totalWickets; }

    public int getBallsFaced() { return ballsFaced; }
    public void setBallsFaced(int ballsFaced) { this.ballsFaced = ballsFaced; }

    public int getFifties() { return fifties; }
    public void setFifties(int fifties) { this.fifties = fifties; }

    public int getCenturies() { return centuries; }
    public void setCenturies(int centuries) { this.centuries = centuries; }

    public int getDaddyHundreds() { return daddyHundreds; }
    public void setDaddyHundreds(int daddyHundreds) { this.daddyHundreds = daddyHundreds; }

    public int getDoubleCenturies() { return doubleCenturies; }
    public void setDoubleCenturies(int doubleCenturies) { this.doubleCenturies = doubleCenturies; }

    public int getDucks() { return ducks; }
    public void setDucks(int ducks) { this.ducks = ducks; }

    public int getCurrentWinStreak() { return currentWinStreak; }
    public void setCurrentWinStreak(int currentWinStreak) { this.currentWinStreak = currentWinStreak; }

    public int getLongestWinStreak() { return longestWinStreak; }
    public void setLongestWinStreak(int longestWinStreak) { this.longestWinStreak = longestWinStreak; }

    public int getAiMatchesPlayed() { return aiMatchesPlayed; }
    public void setAiMatchesPlayed(int aiMatchesPlayed) { this.aiMatchesPlayed = aiMatchesPlayed; }

    public int getAiMatchesWon() { return aiMatchesWon; }
    public void setAiMatchesWon(int aiMatchesWon) { this.aiMatchesWon = aiMatchesWon; }

    public int getFriendMatchesPlayed() { return friendMatchesPlayed; }
    public void setFriendMatchesPlayed(int friendMatchesPlayed) { this.friendMatchesPlayed = friendMatchesPlayed; }

    public int getFriendMatchesWon() { return friendMatchesWon; }
    public void setFriendMatchesWon(int friendMatchesWon) { this.friendMatchesWon = friendMatchesWon; }

    public String getFavoriteMode() {
        if (favoriteMode != null && !favoriteMode.isBlank()) return favoriteMode;
        if (aiMatchesPlayed == 0 && friendMatchesPlayed == 0) return "AI Arena";
        return aiMatchesPlayed >= friendMatchesPlayed ? "AI Arena" : "Friends Arena";
    }
    public void setFavoriteMode(String favoriteMode) { this.favoriteMode = favoriteMode; }

    public double getWinPercentage() {
        if (matchesPlayed == 0) return 0.0;
        return Math.round(((double) matchesWon / matchesPlayed) * 1000.0) / 10.0;
    }

    public double getStrikeRate() {
        if (ballsFaced == 0) return 0.0;
        return Math.round(((double) totalRuns / ballsFaced) * 1000.0) / 10.0;
    }

    public void recordMatch(boolean won, boolean lost, boolean tied, int runsScored) {
        recordMatch(won, lost, tied, runsScored, 0, 0, 0, false);
    }

    public void recordMatch(boolean won, boolean lost, boolean tied, int runsScored, int wicketsLost, int balls) {
        recordMatch(won, lost, tied, runsScored, wicketsLost, balls, 0, false);
    }

    public void recordMatch(boolean won, boolean lost, boolean tied, int runsScored, int wicketsLost, int balls, int wicketsTaken, boolean isAiMatch) {
        this.matchesPlayed++;
        if (won) {
            this.matchesWon++;
            this.currentWinStreak++;
            if (this.currentWinStreak > this.longestWinStreak) {
                this.longestWinStreak = this.currentWinStreak;
            }
        } else if (lost) {
            this.matchesLost++;
            this.currentWinStreak = 0;
        } else if (tied) {
            this.matchesTied++;
            this.currentWinStreak = 0;
        }

        if (isAiMatch) {
            this.aiMatchesPlayed++;
            if (won) this.aiMatchesWon++;
        } else {
            this.friendMatchesPlayed++;
            if (won) this.friendMatchesWon++;
        }
        this.favoriteMode = aiMatchesPlayed >= friendMatchesPlayed ? "AI Arena" : "Friends Arena";

        this.totalRuns += runsScored;
        this.totalWickets += Math.max(0, wicketsTaken);
        this.ballsFaced += balls;

        if (runsScored > this.highestScore) {
            this.highestScore = runsScored;
        }

        if (runsScored >= 200) {
            this.doubleCenturies++;
        } else if (runsScored >= 150) {
            this.daddyHundreds++;
        } else if (runsScored >= 100) {
            this.centuries++;
        } else if (runsScored >= 50) {
            this.fifties++;
        }

        if (wicketsLost > 0 && runsScored == 0) {
            this.ducks++;
        }
    }
}
