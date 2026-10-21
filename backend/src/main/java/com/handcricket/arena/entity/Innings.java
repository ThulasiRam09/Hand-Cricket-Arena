package com.handcricket.arena.entity;

import com.handcricket.arena.game.InningsStatus;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "innings")
public class Innings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batting_player_id")
    private MatchPlayer battingPlayer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bowling_player_id")
    private MatchPlayer bowlingPlayer;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns = 0;

    @Column(name = "wickets_lost", nullable = false)
    private int wicketsLost = 0;

    @Column(name = "balls_faced", nullable = false)
    private int ballsFaced = 0;

    @Column(name = "target_runs")
    private Integer targetRuns;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InningsStatus status = InningsStatus.NOT_STARTED;

    @Column(name = "completion_reason", length = 50)
    private String completionReason;

    @OneToMany(mappedBy = "innings", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("deliveryNumber ASC")
    private List<Delivery> deliveries = new ArrayList<>();

    public Innings() {
    }

    public Innings(Match match, int inningsNumber, MatchPlayer battingPlayer, MatchPlayer bowlingPlayer, Integer targetRuns) {
        this.match = match;
        this.inningsNumber = inningsNumber;
        this.battingPlayer = battingPlayer;
        this.bowlingPlayer = bowlingPlayer;
        this.targetRuns = targetRuns;
        this.status = (inningsNumber == 1) ? InningsStatus.IN_PROGRESS : InningsStatus.NOT_STARTED;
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

    public int getInningsNumber() {
        return inningsNumber;
    }

    public void setInningsNumber(int inningsNumber) {
        this.inningsNumber = inningsNumber;
    }

    public MatchPlayer getBattingPlayer() {
        return battingPlayer;
    }

    public void setBattingPlayer(MatchPlayer battingPlayer) {
        this.battingPlayer = battingPlayer;
    }

    public MatchPlayer getBowlingPlayer() {
        return bowlingPlayer;
    }

    public void setBowlingPlayer(MatchPlayer bowlingPlayer) {
        this.bowlingPlayer = bowlingPlayer;
    }

    public int getTotalRuns() {
        return totalRuns;
    }

    public void setTotalRuns(int totalRuns) {
        this.totalRuns = totalRuns;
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

    public Integer getTargetRuns() {
        return targetRuns;
    }

    public void setTargetRuns(Integer targetRuns) {
        this.targetRuns = targetRuns;
    }

    public InningsStatus getStatus() {
        return status;
    }

    public void setStatus(InningsStatus status) {
        this.status = status;
    }

    public String getCompletionReason() {
        return completionReason;
    }

    public void setCompletionReason(String completionReason) {
        this.completionReason = completionReason;
    }

    public List<Delivery> getDeliveries() {
        return deliveries;
    }

    public void setDeliveries(List<Delivery> deliveries) {
        this.deliveries = deliveries;
    }

    public void addDelivery(Delivery delivery) {
        deliveries.add(delivery);
        delivery.setInnings(this);
    }
}
