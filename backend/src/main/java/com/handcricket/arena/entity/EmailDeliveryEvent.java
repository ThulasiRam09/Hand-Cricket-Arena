package com.handcricket.arena.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "email_delivery_events")
public class EmailDeliveryEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "recipient_email", nullable = false, length = 150)
    private String recipientEmail;

    @Column(name = "template_type", nullable = false, length = 40)
    private String templateType;

    @Column(nullable = false, length = 30)
    private String provider;

    @Column(nullable = false, length = 30)
    private String status; // SENT | FAILED | SKIPPED_UNCONFIGURED

    @Column(name = "error_message", length = 255)
    private String errorMessage;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public EmailDeliveryEvent() {}

    public EmailDeliveryEvent(String recipientEmail, String templateType, String provider, String status, String errorMessage) {
        this.recipientEmail = recipientEmail;
        this.templateType = templateType;
        this.provider = provider;
        this.status = status;
        this.errorMessage = errorMessage != null && errorMessage.length() > 250
                ? errorMessage.substring(0, 250) : errorMessage;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getRecipientEmail() { return recipientEmail; }
    public String getTemplateType() { return templateType; }
    public String getProvider() { return provider; }
    public String getStatus() { return status; }
    public String getErrorMessage() { return errorMessage; }
    public Instant getCreatedAt() { return createdAt; }
}
