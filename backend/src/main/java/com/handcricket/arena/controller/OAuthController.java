package com.handcricket.arena.controller;

import com.handcricket.arena.dto.AuthResponse;
import com.handcricket.arena.email.EmailTemplateBuilder;
import com.handcricket.arena.email.TransactionalEmailService;
import com.handcricket.arena.entity.EmailDeliveryEvent;
import com.handcricket.arena.entity.OAuthAccount;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.oauth.OAuth2ClientConfig;
import com.handcricket.arena.oauth.OAuthExchangeStore;
import com.handcricket.arena.repository.EmailDeliveryEventRepository;
import com.handcricket.arena.repository.OAuthAccountRepository;
import com.handcricket.arena.repository.UserRepository;
import com.handcricket.arena.security.JwtTokenProvider;
import com.handcricket.arena.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
public class OAuthController {

    private final OAuth2ClientConfig clientConfig;
    private final OAuthExchangeStore exchangeStore;
    private final UserRepository userRepository;
    private final OAuthAccountRepository oauthAccountRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;
    private final TransactionalEmailService emailService;
    private final EmailTemplateBuilder templates;
    private final EmailDeliveryEventRepository emailDeliveryEventRepository;
    private final Map<Long, Instant> lastTestEmailAt = new ConcurrentHashMap<>();

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    public OAuthController(
            OAuth2ClientConfig clientConfig,
            OAuthExchangeStore exchangeStore,
            UserRepository userRepository,
            OAuthAccountRepository oauthAccountRepository,
            JwtTokenProvider jwtTokenProvider,
            PasswordEncoder passwordEncoder,
            TransactionalEmailService emailService,
            EmailTemplateBuilder templates,
            EmailDeliveryEventRepository emailDeliveryEventRepository
    ) {
        this.clientConfig = clientConfig;
        this.exchangeStore = exchangeStore;
        this.userRepository = userRepository;
        this.oauthAccountRepository = oauthAccountRepository;
        this.jwtTokenProvider = jwtTokenProvider;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.templates = templates;
        this.emailDeliveryEventRepository = emailDeliveryEventRepository;
    }

    @GetMapping("/providers")
    public ResponseEntity<Map<String, Object>> getProviders() {
        return ResponseEntity.ok(Map.of(
                "google", Map.of(
                        "configured", clientConfig.isGoogleConfigured(),
                        "authorizationUrl", "/oauth2/authorization/google"
                )
        ));
    }

    @GetMapping("/oauth2/success")
    @Transactional(readOnly = true)
    public ResponseEntity<AuthResponse> exchangeCode(@RequestParam String code) {
        Long userId = exchangeStore.consumeLoginCode(code);
        if (userId == null) {
            throw new UnauthorizedException("Invalid or expired sign-in session. Please try again.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Account not found."));
        String token = jwtTokenProvider.generateTokenFromUser(user.getId(), user.getUsername(), user.getEmail());
        return ResponseEntity.ok(new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(), user.getRole().name(), user.isEmailVerified(), false));
    }

    @PostMapping("/oauth2/link")
    @Transactional
    public ResponseEntity<AuthResponse> linkAccount(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        String linkToken = body.get("linkToken");
        String password = body.get("password");

        OAuthExchangeStore.PendingLink pending = exchangeStore.peekLinkToken(linkToken);
        if (pending == null) {
            throw new BadRequestException("This account-linking session has expired. Please try signing in with " + body.getOrDefault("provider", "your provider") + " again.");
        }

        User user = userRepository.findByEmail(pending.email())
                .orElseThrow(() -> new BadRequestException("Matching account not found."));

        // Require verified identity: either active session as that exact user OR password confirmation
        boolean verifiedBySession = principal != null && principal.getId().equals(user.getId());
        boolean verifiedByPassword = user.isHasPassword() && password != null && passwordEncoder.matches(password, user.getPasswordHash());
        if (!verifiedBySession && !verifiedByPassword) {
            throw new UnauthorizedException("Invalid password. Confirm your existing password to link " + pending.provider() + ".");
        }

        exchangeStore.consumeLinkToken(linkToken);

        if (oauthAccountRepository.findByProviderAndProviderSubject(pending.provider(), pending.subject()).isEmpty()) {
            oauthAccountRepository.save(new OAuthAccount(user, pending.provider(), pending.subject(), pending.email(), pending.emailVerified()));
        }
        if (pending.emailVerified() && !user.isEmailVerified()) {
            user.setEmailVerified(true);
            userRepository.save(user);
        }

        emailService.sendAsync(
                user.getEmail(),
                "Security alert: " + pending.provider() + " account linked",
                templates.securityAlert(user.getDisplayName(), pending.provider() + " sign-in was linked to your HandCricket Arena account.", frontendUrl.replaceAll("/+$", "") + "/settings"),
                "SECURITY_ALERT"
        );

        String token = jwtTokenProvider.generateTokenFromUser(user.getId(), user.getUsername(), user.getEmail());
        return ResponseEntity.ok(new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(), user.getRole().name(), user.isEmailVerified(), false));
    }

    @GetMapping("/email-status")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getEmailStatus(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        User user = userRepository.findById(principal.getId()).orElseThrow();
        String resolvedProvider = emailService.resolveProvider();
        List<Map<String, Object>> recentEvents = emailDeliveryEventRepository
                .findByRecipientEmailOrderByCreatedAtDesc(user.getEmail().toLowerCase())
                .stream()
                .limit(10)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("templateType", e.getTemplateType());
                    m.put("provider", e.getProvider());
                    m.put("status", e.getStatus());
                    m.put("errorMessage", e.getErrorMessage());
                    m.put("createdAt", e.getCreatedAt());
                    return m;
                })
                .toList();
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("provider", resolvedProvider);
        resp.put("configured", !"none".equals(resolvedProvider));
        resp.put("from", emailService.resolveFromAddress(resolvedProvider));
        resp.put("emailNotificationsEnabled", user.isEmailNotificationsEnabled());
        resp.put("recentEvents", recentEvents);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/email-test")
    public ResponseEntity<?> sendTestEmail(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Instant now = Instant.now();
        Instant prev = lastTestEmailAt.get(principal.getId());
        if (prev != null && now.isBefore(prev.plusSeconds(10))) {
            throw new BadRequestException("Please wait a few seconds before sending another test email.");
        }
        lastTestEmailAt.put(principal.getId(), now);

        User user = userRepository.findById(principal.getId()).orElseThrow();
        String resolvedProvider = emailService.resolveProvider();
        String from = emailService.resolveFromAddress(resolvedProvider);
        boolean sent = emailService.sendNow(
                user.getEmail(),
                "HandCricket Arena — Email Delivery Test",
                templates.signInAlert(user.getDisplayName(), "Email Delivery Test", frontendUrl.replaceAll("/+$", "")),
                "TEST_EMAIL"
        );
        List<EmailDeliveryEvent> events = emailDeliveryEventRepository
                .findByRecipientEmailOrderByCreatedAtDesc(user.getEmail().toLowerCase());
        EmailDeliveryEvent latest = events.isEmpty() ? null : events.get(0);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("sent", sent);
        resp.put("provider", resolvedProvider);
        resp.put("from", from);
        resp.put("recipient", user.getEmail());
        resp.put("status", latest != null ? latest.getStatus() : (sent ? "SENT" : "FAILED"));
        resp.put("errorMessage", latest != null ? latest.getErrorMessage() : null);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/linked-accounts")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getLinkedAccounts(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        User user = userRepository.findById(principal.getId()).orElseThrow();
        List<Map<String, Object>> providers = oauthAccountRepository.findByUserId(user.getId()).stream().map(a -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("provider", a.getProvider());
            m.put("email", a.getProviderEmail());
            m.put("linkedAt", a.getLinkedAt());
            return m;
        }).toList();
        return ResponseEntity.ok(Map.of(
                "hasPassword", user.isHasPassword(),
                "emailVerified", user.isEmailVerified(),
                "providers", providers
        ));
    }

    @DeleteMapping("/linked-accounts/{provider}")
    @Transactional
    public ResponseEntity<?> unlinkAccount(@AuthenticationPrincipal UserPrincipal principal, @PathVariable String provider) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        String prov = provider.trim().toUpperCase();
        User user = userRepository.findById(principal.getId()).orElseThrow();
        OAuthAccount account = oauthAccountRepository.findByUserIdAndProvider(user.getId(), prov)
                .orElseThrow(() -> new BadRequestException(prov + " is not linked to your account."));

        long linkedCount = oauthAccountRepository.countByUserId(user.getId());
        if (!user.isHasPassword() && linkedCount <= 1) {
            throw new BadRequestException("Cannot unlink your only sign-in method. Set a password via Forgot Password first.");
        }

        oauthAccountRepository.delete(account);
        emailService.sendAsync(
                user.getEmail(),
                "Security alert: " + prov + " account unlinked",
                templates.securityAlert(user.getDisplayName(), prov + " sign-in was removed from your HandCricket Arena account.", frontendUrl.replaceAll("/+$", "") + "/settings"),
                "SECURITY_ALERT"
        );
        return ResponseEntity.ok(Map.of("message", prov + " account unlinked."));
    }
}
