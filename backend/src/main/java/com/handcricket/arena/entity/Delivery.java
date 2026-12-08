package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "deliveries")
public class Delivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "innings_id", nullable = false)
    private Innings innings;

    @Column(name = "delivery_number", nullable = false)
    private int deliveryNumber;

    @Column(name = "batter_number", nullable = false)
    private int batterNumber;

    @Column(name = "opponent_number", nullable = false)
    private int opponentNumber;

    @Column(name = "runs_scored", nullable = false)
    private int runsScored;

    @Column(name = "is_wicket", nullable = false)
    private boolean wicket;

    @Column(length = 255)
    private String commentary;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Delivery() {
    }

    public Delivery(Innings innings, int deliveryNumber, int batterNumber, int opponentNumber, int runsScored, boolean wicket, String commentary) {
        this.innings = innings;
        this.deliveryNumber = deliveryNumber;
        this.batterNumber = batterNumber;
        this.opponentNumber = opponentNumber;
        this.runsScored = runsScored;
        this.wicket = wicket;
        this.commentary = commentary;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Innings getInnings() {
        return innings;
    }

    public void setInnings(Innings innings) {
        this.innings = innings;
    }

    public int getDeliveryNumber() {
        return deliveryNumber;
    }

    public void setDeliveryNumber(int deliveryNumber) {
        this.deliveryNumber = deliveryNumber;
    }

    public int getBatterNumber() {
        return batterNumber;
    }

    public void setBatterNumber(int batterNumber) {
        this.batterNumber = batterNumber;
    }

    public int getOpponentNumber() {
        return opponentNumber;
    }

    public void setOpponentNumber(int opponentNumber) {
        this.opponentNumber = opponentNumber;
    }

    public int getRunsScored() {
        return runsScored;
    }

    public void setRunsScored(int runsScored) {
        this.runsScored = runsScored;
    }

    public boolean isWicket() {
        return wicket;
    }

    public void setWicket(boolean wicket) {
        this.wicket = wicket;
    }

    public String getCommentary() {
        return commentary;
    }

    public void setCommentary(String commentary) {
        this.commentary = commentary;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
