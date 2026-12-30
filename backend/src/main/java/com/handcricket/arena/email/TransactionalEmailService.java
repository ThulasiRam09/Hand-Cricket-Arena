package com.handcricket.arena.email;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.entity.EmailDeliveryEvent;
import com.handcricket.arena.repository.EmailDeliveryEventRepository;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Multi-provider transactional email service supporting Resend, SendGrid, and SMTP.
 * Records delivery events without ever logging verification or password-reset tokens.
 */
@Service
public class TransactionalEmailService {

    private static final Logger log = LoggerFactory.getLogger(TransactionalEmailService.class);
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final EmailDeliveryEventRepository eventRepository;
    private final ObjectMapper objectMapper;
    private final JavaMailSender mailSender;
    private final HttpClient httpClient;

    @Value("${app.email.provider:auto}")
    private String provider;

    @Value("${app.email.from:}")
    private String fromEmail;

    @Value("${app.email.resend-api-key:}")
    private String resendApiKey;

    @Value("${app.email.sendgrid-api-key:}")
    private String sendgridApiKey;

    @Value("${spring.mail.host:}")
    private String smtpHost;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    public TransactionalEmailService(
            EmailDeliveryEventRepository eventRepository,
            ObjectMapper objectMapper,
            @Autowired(required = false) JavaMailSender mailSender
    ) {
        this.eventRepository = eventRepository;
        this.objectMapper = objectMapper;
        this.mailSender = mailSender;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    static String clean(String value) {
        if (value == null) return "";
        String trimmed = value.trim();
        if (trimmed.length() >= 2
                && ((trimmed.startsWith("\"") && trimmed.endsWith("\""))
                || (trimmed.startsWith("'") && trimmed.endsWith("'")))) {
            trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
        }
        return trimmed;
    }

    public String resolveProvider() {
        String raw = clean(provider).toLowerCase();
        if (raw.equals("resend") || raw.equals("sendgrid") || raw.equals("smtp") || raw.equals("none")) {
            return raw;
        }
        if (!clean(resendApiKey).isEmpty()) return "resend";
        if (!clean(sendgridApiKey).isEmpty()) return "sendgrid";
        if (!clean(smtpHost).isEmpty() && mailSender != null) return "smtp";
        return "none";
    }

    public String resolveFromAddress(String mode) {
        String cleaned = clean(fromEmail);
        if (!cleaned.isEmpty()) return cleaned;
        if ("resend".equals(mode)) return "HandCricket Arena <onboarding@resend.dev>";
        if ("smtp".equals(mode) && !clean(smtpUsername).isEmpty()) return clean(smtpUsername);
        return "noreply@handcricket-arena.com";
    }

    @PostConstruct
    void logConfiguration() {
        String mode = resolveProvider();
        log.info("TransactionalEmailService initialized: provider={}, from={}", mode, resolveFromAddress(mode));
    }

    @Async
    public void sendAsync(String to, String subject, String htmlBody, String templateType) {
        sendNow(to, subject, htmlBody, templateType);
    }

    public boolean sendNow(String to, String subject, String htmlBody, String templateType) {
        if (to == null || !EMAIL_PATTERN.matcher(to.trim()).matches()) {
            log.warn("Skipped email ({}) due to invalid recipient address.", templateType);
            return false;
        }
        String recipient = to.trim().toLowerCase();
        String mode = resolveProvider();
        String sender = resolveFromAddress(mode);

        try {
            switch (mode) {
                case "resend" -> {
                    String apiKey = clean(resendApiKey);
                    if (apiKey.isEmpty()) {
                        recordEvent(recipient, templateType, "RESEND", "SKIPPED_UNCONFIGURED", "RESEND_API_KEY not set");
                        return false;
                    }
                    sendViaResend(sender, recipient, subject, htmlBody, apiKey);
                    log.info("Delivered {} email via resend to {}", templateType, recipient);
                    recordEvent(recipient, templateType, "RESEND", "SENT", null);
                    return true;
                }
                case "sendgrid" -> {
                    String apiKey = clean(sendgridApiKey);
                    if (apiKey.isEmpty()) {
                        recordEvent(recipient, templateType, "SENDGRID", "SKIPPED_UNCONFIGURED", "SENDGRID_API_KEY not set");
                        return false;
                    }
                    sendViaSendGrid(sender, recipient, subject, htmlBody, apiKey);
                    log.info("Delivered {} email via sendgrid to {}", templateType, recipient);
                    recordEvent(recipient, templateType, "SENDGRID", "SENT", null);
                    return true;
                }
                case "smtp" -> {
                    if (mailSender == null) {
                        recordEvent(recipient, templateType, "SMTP", "SKIPPED_UNCONFIGURED", "JavaMailSender not configured");
                        return false;
                    }
                    sendViaSmtp(sender, recipient, subject, htmlBody);
                    log.info("Delivered {} email via smtp to {}", templateType, recipient);
                    recordEvent(recipient, templateType, "SMTP", "SENT", null);
                    return true;
                }
                default -> {
                    log.info("Email provider not configured (EMAIL_PROVIDER=none). Recorded {} event for {}.", templateType, recipient);
                    recordEvent(recipient, templateType, "NONE", "SKIPPED_UNCONFIGURED", "Configure EMAIL_PROVIDER (resend|sendgrid|smtp) for live delivery");
                    return false;
                }
            }
        } catch (Exception ex) {
            log.error("Failed to deliver {} email via {} to {}: {}", templateType, mode, recipient, ex.getMessage());
            recordEvent(recipient, templateType, mode.toUpperCase(), "FAILED", ex.getMessage());
            return false;
        }
    }

    private void sendViaResend(String sender, String to, String subject, String html, String apiKey) throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "from", sender,
                "to", List.of(to),
                "subject", subject,
                "html", html
        ));
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.resend.com/emails"))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();
        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("Resend API returned status " + resp.statusCode() + ": " + compactBody(resp.body()));
        }
    }

    private void sendViaSendGrid(String sender, String to, String subject, String html, String apiKey) throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "personalizations", List.of(Map.of("to", List.of(Map.of("email", to)))),
                "from", Map.of("email", sender, "name", "HandCricket Arena"),
                "subject", subject,
                "content", List.of(Map.of("type", "text/html", "value", html))
        ));
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.sendgrid.com/v3/mail/send"))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();
        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("SendGrid API returned status " + resp.statusCode() + ": " + compactBody(resp.body()));
        }
    }

    private void sendViaSmtp(String sender, String to, String subject, String html) throws Exception {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(sender);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(html, true);
        mailSender.send(message);
    }

    private static String compactBody(String body) {
        if (body == null || body.isBlank()) return "(empty response)";
        String normalized = body.replaceAll("\\s+", " ").trim();
        return normalized.length() > 220 ? normalized.substring(0, 220) : normalized;
    }

    private void recordEvent(String to, String templateType, String prov, String status, String err) {
        try {
            eventRepository.save(new EmailDeliveryEvent(to, templateType, prov, status, err));
        } catch (Exception ex) {
            log.warn("Could not persist email delivery event: {}", ex.getMessage());
        }
    }
}
