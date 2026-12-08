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

    @Column(name = "balls_faced", nullable = false)
    private int ballsFaced = 0;

    @Column(name = "fifties", nullable = false)
    private int fifties = 0;

    @Column(name = "centuries", nullable = false)
    private int centuries = 0;

    @Column(name = "daddy_hundreds", nullable = false)
    private int daddyHundreds = 0; // 150+

    @Column(name = "double_centuries", nullable = false)
    private int doubleCenturies = 0; // 200+

    @Column(name = "ducks", nullable = false)
    private int ducks = 0; // dismissed with 0 runs

    public PlayerStatistics() {
    }

    public PlayerStatistics(User user) {
        this.user = user;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public int getMatchesPlayed() {
        return matchesPlayed;
    }

    public void setMatchesPlayed(int matchesPlayed) {
        this.matchesPlayed = matchesPlayed;
    }

    public int getMatchesWon() {
        return matchesWon;
    }

    public void setMatchesWon(int matchesWon) {
        this.matchesWon = matchesWon;
    }

    public int getMatchesLost() {
        return matchesLost;
    }

    public void setMatchesLost(int matchesLost) {
        this.matchesLost = matchesLost;
    }

    public int getMatchesTied() {
        return matchesTied;
    }

    public void setMatchesTied(int matchesTied) {
        this.matchesTied = matchesTied;
    }

    public int getHighestScore() {
        return highestScore;
    }

    public void setHighestScore(int highestScore) {
        this.highestScore = highestScore;
    }

    public int getTotalRuns() {
        return totalRuns;
    }

    public void setTotalRuns(int totalRuns) {
        this.totalRuns = totalRuns;
    }

    public int getBallsFaced() {
        return ballsFaced;
    }

    public void setBallsFaced(int ballsFaced) {
        this.ballsFaced = ballsFaced;
    }

    public int getFifties() {
        return fifties;
    }

    public void setFifties(int fifties) {
        this.fifties = fifties;
    }

    public int getCenturies() {
        return centuries;
    }

    public void setCenturies(int centuries) {
        this.centuries = centuries;
    }

    public int getDaddyHundreds() {
        return daddyHundreds;
    }

    public void setDaddyHundreds(int daddyHundreds) {
        this.daddyHundreds = daddyHundreds;
    }

    public int getDoubleCenturies() {
        return doubleCenturies;
    }

    public void setDoubleCenturies(int doubleCenturies) {
        this.doubleCenturies = doubleCenturies;
    }

    public int getDucks() {
        return ducks;
    }

    public void setDucks(int ducks) {
        this.ducks = ducks;
    }

    public double getWinPercentage() {
        if (matchesPlayed == 0) return 0.0;
        return Math.round(((double) matchesWon / matchesPlayed) * 1000.0) / 10.0;
    }

    public double getStrikeRate() {
        if (ballsFaced == 0) return 0.0;
        return Math.round(((double) totalRuns / ballsFaced) * 1000.0) / 10.0;
    }

    public void recordMatch(boolean won, boolean lost, boolean tied, int runsScored) {
        recordMatch(won, lost, tied, runsScored, 0, 0);
    }

    public void recordMatch(boolean won, boolean lost, boolean tied, int runsScored, int wicketsLost, int balls) {
        this.matchesPlayed++;
        if (won) {
            this.matchesWon++;
        } else if (lost) {
            this.matchesLost++;
        } else if (tied) {
            this.matchesTied++;
        }

        this.totalRuns += runsScored;
        this.ballsFaced += balls;

        if (runsScored > this.highestScore) {
            this.highestScore = runsScored;
        }

        // Milestones
        if (runsScored >= 200) {
            this.doubleCenturies++;
        } else if (runsScored >= 150) {
            this.daddyHundreds++;
        } else if (runsScored >= 100) {
            this.centuries++;
        } else if (runsScored >= 50) {
            this.fifties++;
        }

        // Ducks: dismissed for 0
        if (wicketsLost > 0 && runsScored == 0) {
            this.ducks++;
        }
    }
}
