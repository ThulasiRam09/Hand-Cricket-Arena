package com.handcricket.arena.email;

import com.handcricket.arena.entity.EmailVerificationToken;
import com.handcricket.arena.entity.PasswordResetToken;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.repository.EmailVerificationTokenRepository;
import com.handcricket.arena.repository.PasswordResetTokenRepository;
import com.handcricket.arena.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class EmailAuthService {

    private static final int RATE_MAX = 3;
    private static final long RATE_WINDOW_MS = 15 * 60 * 1000L; // 15 minutes

    private final UserRepository userRepository;
    private final EmailVerificationTokenRepository verificationTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final TransactionalEmailService emailService;
    private final EmailTemplateBuilder templates;
    private final PasswordEncoder passwordEncoder;

    private final Map<String, Deque<Long>> rateBuckets = new ConcurrentHashMap<>();

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    public EmailAuthService(
            UserRepository userRepository,
            EmailVerificationTokenRepository verificationTokenRepository,
            PasswordResetTokenRepository resetTokenRepository,
            TransactionalEmailService emailService,
            EmailTemplateBuilder templates,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.emailService = emailService;
        this.templates = templates;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public String issueAndSendVerification(User user) {
        String raw = TokenHashUtil.generateRawToken();
        String hash = TokenHashUtil.sha256Hex(raw);
        verificationTokenRepository.save(new EmailVerificationToken(user, hash, Instant.now().plus(24, ChronoUnit.HOURS)));

        String url = frontendUrl.replaceAll("/+$", "") + "/verify-email?token=" + URLEncoder.encode(raw, StandardCharsets.UTF_8);
        emailService.sendAsync(
                user.getEmail(),
                "Verify your email — HandCricket Arena",
                templates.verification(user.getDisplayName(), url),
                "EMAIL_VERIFICATION"
        );
        return raw;
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadRequestException("Verification token is required.");
        }
        String hash = TokenHashUtil.sha256Hex(rawToken.trim());
        EmailVerificationToken token = verificationTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification link."));

        if (!token.isValid()) {
            throw new BadRequestException("Verification link has already been used or expired.");
        }

        token.setUsedAt(Instant.now());
        verificationTokenRepository.save(token);

        User user = token.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);

        emailService.sendAsync(
                user.getEmail(),
                "Welcome to HandCricket Arena!",
                templates.welcome(user.getDisplayName(), frontendUrl.replaceAll("/+$", "")),
                "WELCOME"
        );
    }

    @Transactional
    public void resendVerification(String email) {
        if (email == null || email.isBlank()) return;
        String clean = email.trim().toLowerCase();
        checkRateLimit("verif:" + clean);
        userRepository.findByEmail(clean).ifPresent(user -> {
            if (!user.isEmailVerified()) {
                issueAndSendVerification(user);
            }
        });
    }

    @Transactional
    public void requestPasswordReset(String email) {
        if (email == null || email.isBlank()) return;
        String clean = email.trim().toLowerCase();
        checkRateLimit("reset:" + clean);
        // Never reveal whether the email exists
        userRepository.findByEmail(clean).ifPresent(user -> {
            String raw = TokenHashUtil.generateRawToken();
            String hash = TokenHashUtil.sha256Hex(raw);
            resetTokenRepository.save(new PasswordResetToken(user, hash, Instant.now().plus(30, ChronoUnit.MINUTES)));

            String url = frontendUrl.replaceAll("/+$", "") + "/reset-password?token=" + URLEncoder.encode(raw, StandardCharsets.UTF_8);
            emailService.sendAsync(
                    user.getEmail(),
                    "Reset your HandCricket Arena password",
                    templates.passwordReset(user.getDisplayName(), url),
                    "PASSWORD_RESET"
            );
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadRequestException("Reset token is required.");
        }
        validatePasswordStrength(newPassword);

        String hash = TokenHashUtil.sha256Hex(rawToken.trim());
        PasswordResetToken token = resetTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset link."));

        if (!token.isValid()) {
            throw new BadRequestException("This password reset link has expired or already been used.");
        }

        token.setUsedAt(Instant.now());
        resetTokenRepository.save(token);

        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setHasPassword(true);
        user.setEmailVerified(true);
        userRepository.save(user);

        emailService.sendAsync(
                user.getEmail(),
                "Security alert: Password changed — HandCricket Arena",
                templates.securityAlert(user.getDisplayName(), "Your password was successfully changed.", frontendUrl.replaceAll("/+$", "") + "/settings"),
                "SECURITY_ALERT"
        );
    }

    public static void validatePasswordStrength(String password) {
        if (password == null || password.length() < 8) {
            throw new BadRequestException("Password must be at least 8 characters long.");
        }
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            throw new BadRequestException("Password must contain at least one letter and one number.");
        }
    }

    private void checkRateLimit(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> q = rateBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && now - q.peekFirst() > RATE_WINDOW_MS) {
                q.pollFirst();
            }
            if (q.size() >= RATE_MAX) {
                throw new BadRequestException("Too many email requests. Please wait 15 minutes before trying again.");
            }
            q.addLast(now);
        }
    }
}
