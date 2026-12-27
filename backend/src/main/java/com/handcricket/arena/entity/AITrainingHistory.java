package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ai_training_history")
public class AITrainingHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Column(nullable = false, length = 20)
    private String difficulty;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(name = "delivery_number", nullable = false)
    private int deliveryNumber;

    @Column(name = "user_role", nullable = false, length = 10)
    private String userRole;

    @Column(name = "user_choice", nullable = false)
    private int userChoice;

    @Column(name = "ai_predicted_user_choice", nullable = false)
    private int aiPredictedUserChoice;

    @Column(name = "ai_chosen_number", nullable = false)
    private int aiChosenNumber;

    @Column(name = "prediction_correct", nullable = false)
    private boolean predictionCorrect;

    @Column(name = "confidence_score", nullable = false)
    private double confidenceScore;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AITrainingHistory() {}

    public AITrainingHistory(User user, Match match, String difficulty, int inningsNumber, int deliveryNumber,
                             String userRole, int userChoice, int aiPredictedUserChoice, int aiChosenNumber,
                             boolean predictionCorrect, double confidenceScore) {
        this.user = user;
        this.match = match;
        this.difficulty = difficulty;
        this.inningsNumber = inningsNumber;
        this.deliveryNumber = deliveryNumber;
        this.userRole = userRole;
        this.userChoice = userChoice;
        this.aiPredictedUserChoice = aiPredictedUserChoice;
        this.aiChosenNumber = aiChosenNumber;
        this.predictionCorrect = predictionCorrect;
        this.confidenceScore = confidenceScore;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Match getMatch() { return match; }
    public void setMatch(Match match) { this.match = match; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public int getInningsNumber() { return inningsNumber; }
    public void setInningsNumber(int inningsNumber) { this.inningsNumber = inningsNumber; }

    public int getDeliveryNumber() { return deliveryNumber; }
    public void setDeliveryNumber(int deliveryNumber) { this.deliveryNumber = deliveryNumber; }

    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }

    public int getUserChoice() { return userChoice; }
    public void setUserChoice(int userChoice) { this.userChoice = userChoice; }

    public int getAiPredictedUserChoice() { return aiPredictedUserChoice; }
    public void setAiPredictedUserChoice(int aiPredictedUserChoice) { this.aiPredictedUserChoice = aiPredictedUserChoice; }

    public int getAiChosenNumber() { return aiChosenNumber; }
    public void setAiChosenNumber(int aiChosenNumber) { this.aiChosenNumber = aiChosenNumber; }

    public boolean isPredictionCorrect() { return predictionCorrect; }
    public void setPredictionCorrect(boolean predictionCorrect) { this.predictionCorrect = predictionCorrect; }

    public double getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(double confidenceScore) { this.confidenceScore = confidenceScore; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
