package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "milestone_events", uniqueConstraints = {
        @UniqueConstraint(name = "uq_milestone_once", columnNames = {"match_id", "innings_number", "match_player_id", "milestone_runs"})
})
public class MilestoneEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_player_id", nullable = false)
    private MatchPlayer matchPlayer;

    @Column(name = "player_name", nullable = false, length = 100)
    private String playerName;

    @Column(name = "is_computer", nullable = false)
    private boolean computer = false;

    @Column(name = "milestone_runs", nullable = false)
    private int milestoneRuns;

    @Column(name = "score_at_milestone", nullable = false)
    private int scoreAtMilestone;

    @Column(name = "balls_at_milestone", nullable = false)
    private int ballsAtMilestone;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public MilestoneEvent() {}

    public MilestoneEvent(Match match, int inningsNumber, MatchPlayer matchPlayer,
                          int milestoneRuns, int scoreAtMilestone, int ballsAtMilestone) {
        this.match = match;
        this.inningsNumber = inningsNumber;
        this.matchPlayer = matchPlayer;
        this.playerName = matchPlayer.getPlayerName();
        this.computer = matchPlayer.isComputer();
        this.milestoneRuns = milestoneRuns;
        this.scoreAtMilestone = scoreAtMilestone;
        this.ballsAtMilestone = ballsAtMilestone;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Match getMatch() { return match; }
    public int getInningsNumber() { return inningsNumber; }
    public MatchPlayer getMatchPlayer() { return matchPlayer; }
    public String getPlayerName() { return playerName; }
    public boolean isComputer() { return computer; }
    public int getMilestoneRuns() { return milestoneRuns; }
    public int getScoreAtMilestone() { return scoreAtMilestone; }
    public int getBallsAtMilestone() { return ballsAtMilestone; }
    public Instant getCreatedAt() { return createdAt; }
}
