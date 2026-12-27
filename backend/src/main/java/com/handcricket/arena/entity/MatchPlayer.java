package com.handcricket.arena.entity;

import com.handcricket.arena.game.MatchResultType;
import jakarta.persistence.*;

@Entity
@Table(name = "match_players")
public class MatchPlayer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "player_name", nullable = false, length = 100)
    private String playerName;

    @Column(name = "guest_token", length = 120)
    private String guestToken;

    @Column(name = "is_computer", nullable = false)
    private boolean computer = false;

    @Column(name = "batting_order")
    private Integer battingOrder = 1; // 1 = bats in innings 1, 2 = bats in innings 2

    @Column(name = "final_score")
    private int finalScore = 0;

    @Column(name = "wickets_lost")
    private int wicketsLost = 0;

    @Column(name = "balls_faced")
    private int ballsFaced = 0;

    @Column(name = "wickets_taken", nullable = false)
    private int wicketsTaken = 0;

    @Column(name = "is_ready", nullable = false)
    private boolean ready = false;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private MatchResultType result;

    public MatchPlayer() {
    }

    public MatchPlayer(Match match, User user, String playerName, boolean isComputer, Integer battingOrder) {
        this.match = match;
        this.user = user;
        this.playerName = playerName;
        this.computer = isComputer;
        this.battingOrder = battingOrder;
        this.ready = isComputer; // Computer is always ready
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Match getMatch() {
        return match;
    }

    public void setMatch(Match match) {
        this.match = match;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getPlayerName() {
        return playerName;
    }

    public void setPlayerName(String playerName) {
        this.playerName = playerName;
    }

    public String getGuestToken() {
        return guestToken;
    }

    public void setGuestToken(String guestToken) {
        this.guestToken = guestToken;
    }

    public boolean isComputer() {
        return computer;
    }

    public void setComputer(boolean computer) {
        this.computer = computer;
    }

    public Integer getBattingOrder() {
        return battingOrder;
    }

    public void setBattingOrder(Integer battingOrder) {
        this.battingOrder = battingOrder;
    }

    public int getFinalScore() {
        return finalScore;
    }

    public void setFinalScore(int finalScore) {
        this.finalScore = finalScore;
    }

    public int getWicketsLost() {
        return wicketsLost;
    }

    public void setWicketsLost(int wicketsLost) {
        this.wicketsLost = wicketsLost;
    }

    public int getBallsFaced() {
        return ballsFaced;
    }

    public void setBallsFaced(int ballsFaced) {
        this.ballsFaced = ballsFaced;
    }

    public int getWicketsTaken() {
        return wicketsTaken;
    }

    public void setWicketsTaken(int wicketsTaken) {
        this.wicketsTaken = wicketsTaken;
    }

    public void incrementWicketsTaken() {
        this.wicketsTaken++;
    }

    public boolean isReady() {
        return ready;
    }

    public void setReady(boolean ready) {
        this.ready = ready;
    }

    public MatchResultType getResult() {
        return result;
    }

    public void setResult(MatchResultType result) {
        this.result = result;
    }
}
