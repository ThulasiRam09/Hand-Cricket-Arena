package com.handcricket.arena.service;

import com.handcricket.arena.email.EmailTemplateBuilder;
import com.handcricket.arena.email.TransactionalEmailService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Facade delegating all outbound email to TransactionalEmailService.
 */
@Service
public class EmailService {

    private final TransactionalEmailService transactionalEmailService;
    private final EmailTemplateBuilder templateBuilder;

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    public EmailService(TransactionalEmailService transactionalEmailService, EmailTemplateBuilder templateBuilder) {
        this.transactionalEmailService = transactionalEmailService;
        this.templateBuilder = templateBuilder;
    }

    public void sendWelcomeEmail(String recipientEmail, String username, String provider) {
        transactionalEmailService.sendAsync(
                recipientEmail,
                "Welcome to HandCricket Arena, " + username + "!",
                templateBuilder.welcome(username, frontendUrl.replaceAll("/+$", "")),
                "WELCOME"
        );
    }

    public void sendSignInEmail(String recipientEmail, String displayName, String methodLabel) {
        transactionalEmailService.sendAsync(
                recipientEmail,
                "Signed in to HandCricket Arena",
                templateBuilder.signInAlert(displayName, methodLabel, frontendUrl.replaceAll("/+$", "")),
                "SIGN_IN"
        );
    }
}
