package com.handcricket.arena.entity;

import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.game.MatchStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", unique = true, length = 16)
    private String roomCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "match_mode", nullable = false, length = 20)
    private MatchMode matchMode;

    @Enumerated(EnumType.STRING)
    @Column(name = "format_type", nullable = false, length = 20)
    private FormatType formatType;

    @Column(name = "overs_limit")
    private Integer oversLimit;

    @Column(name = "wickets_limit")
    private Integer wicketsLimit;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private MatchStatus status = MatchStatus.WAITING_FOR_PLAYERS;

    @Column(name = "current_innings")
    private Integer currentInnings = 1;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_id")
    private User winner;

    @Column(name = "result_summary", length = 255)
    private String resultSummary;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @OneToMany(mappedBy = "match", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MatchPlayer> players = new ArrayList<>();

    @OneToMany(mappedBy = "match", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Innings> innings = new ArrayList<>();

    public Match() {
    }

    public Match(String roomCode, MatchMode matchMode, FormatType formatType, Integer oversLimit, Integer wicketsLimit) {
        this.roomCode = roomCode;
        this.matchMode = matchMode;
        this.formatType = formatType;
        this.oversLimit = oversLimit;
        this.wicketsLimit = wicketsLimit;
        this.status = (matchMode == MatchMode.COMPUTER) ? MatchStatus.IN_PROGRESS : MatchStatus.WAITING_FOR_PLAYERS;
        this.currentInnings = 1;
        this.createdAt = Instant.now();
        if (matchMode == MatchMode.COMPUTER) {
            this.startedAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRoomCode() {
        return roomCode;
    }

    public void setRoomCode(String roomCode) {
        this.roomCode = roomCode;
    }

    public MatchMode getMatchMode() {
        return matchMode;
    }

    public void setMatchMode(MatchMode matchMode) {
        this.matchMode = matchMode;
    }

    public FormatType getFormatType() {
        return formatType;
    }

    public void setFormatType(FormatType formatType) {
        this.formatType = formatType;
    }

    public Integer getOversLimit() {
        return oversLimit;
    }

    public void setOversLimit(Integer oversLimit) {
        this.oversLimit = oversLimit;
    }

    public Integer getWicketsLimit() {
        return wicketsLimit;
    }

    public void setWicketsLimit(Integer wicketsLimit) {
        this.wicketsLimit = wicketsLimit;
    }

    public MatchStatus getStatus() {
        return status;
    }

    public void setStatus(MatchStatus status) {
        this.status = status;
    }

    public Integer getCurrentInnings() {
        return currentInnings;
    }

    public void setCurrentInnings(Integer currentInnings) {
        this.currentInnings = currentInnings;
    }

    public User getWinner() {
        return winner;
    }

    public void setWinner(User winner) {
        this.winner = winner;
    }

    public String getResultSummary() {
        return resultSummary;
    }

    public void setResultSummary(String resultSummary) {
        this.resultSummary = resultSummary;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public List<MatchPlayer> getPlayers() {
        return players;
    }

    public void setPlayers(List<MatchPlayer> players) {
        this.players = players;
    }

    public void addPlayer(MatchPlayer player) {
        players.add(player);
        player.setMatch(this);
    }

    public List<Innings> getInnings() {
        return innings;
    }

    public void setInnings(List<Innings> innings) {
        this.innings = innings;
    }

    public void addInnings(Innings inn) {
        innings.add(inn);
        inn.setMatch(this);
    }
}
