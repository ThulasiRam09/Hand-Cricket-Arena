package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "match_events")
public class MatchEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber = 1;

    @Column(name = "delivery_number")
    private Integer deliveryNumber;

    @Column(name = "event_type", nullable = false, length = 40)
    private String eventType;

    @Column(name = "actor_player_id")
    private Long actorPlayerId;

    @Column(name = "actor_name", length = 100)
    private String actorName;

    @Column(length = 160)
    private String title;

    @Column(length = 500)
    private String message;

    @Column(name = "metadata_json", columnDefinition = "TEXT")
    private String metadataJson;

    @Column(name = "sequence_number", nullable = false)
    private Long sequenceNumber = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public MatchEvent() {}

    public MatchEvent(Match match, int inningsNumber, Integer deliveryNumber, String eventType,
                      Long actorPlayerId, String actorName, String title, String message,
                      String metadataJson, Long sequenceNumber) {
        this.match = match;
        this.inningsNumber = inningsNumber;
        this.deliveryNumber = deliveryNumber;
        this.eventType = eventType;
        this.actorPlayerId = actorPlayerId;
        this.actorName = actorName;
        this.title = title;
        this.message = message;
        this.metadataJson = metadataJson;
        this.sequenceNumber = sequenceNumber != null ? sequenceNumber : 0L;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Match getMatch() { return match; }
    public void setMatch(Match match) { this.match = match; }
    public int getInningsNumber() { return inningsNumber; }
    public Integer getDeliveryNumber() { return deliveryNumber; }
    public String getEventType() { return eventType; }
    public Long getActorPlayerId() { return actorPlayerId; }
    public String getActorName() { return actorName; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public String getMetadataJson() { return metadataJson; }
    public Long getSequenceNumber() { return sequenceNumber; }
    public void setSequenceNumber(Long sequenceNumber) { this.sequenceNumber = sequenceNumber; }
    public Instant getCreatedAt() { return createdAt; }
}
