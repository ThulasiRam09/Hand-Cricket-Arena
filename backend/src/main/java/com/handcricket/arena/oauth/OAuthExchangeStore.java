package com.handcricket.arena.oauth;

import com.handcricket.arena.email.TokenHashUtil;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Short-lived, single-use exchange store so OAuth2 JWTs are never placed in URL query strings.
 */
@Component
public class OAuthExchangeStore {

    public record PendingLink(String provider, String subject, String email, boolean emailVerified, String name, String picture, Instant expiresAt) {}
    private record LoginCode(Long userId, Instant expiresAt) {}

    private static final long TTL_SECONDS = 120;
    private final Map<String, LoginCode> loginCodes = new ConcurrentHashMap<>();
    private final Map<String, PendingLink> pendingLinks = new ConcurrentHashMap<>();

    public String createLoginCode(Long userId) {
        cleanup();
        String code = TokenHashUtil.generateRawToken();
        loginCodes.put(code, new LoginCode(userId, Instant.now().plusSeconds(TTL_SECONDS)));
        return code;
    }

    public Long consumeLoginCode(String code) {
        if (code == null || code.isBlank()) return null;
        LoginCode entry = loginCodes.remove(code.trim());
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) return null;
        return entry.userId();
    }

    public String createLinkToken(String provider, String subject, String email, boolean emailVerified, String name, String picture) {
        cleanup();
        String token = TokenHashUtil.generateRawToken();
        pendingLinks.put(token, new PendingLink(provider, subject, email, emailVerified, name, picture, Instant.now().plusSeconds(300)));
        return token;
    }

    public PendingLink consumeLinkToken(String token) {
        if (token == null || token.isBlank()) return null;
        PendingLink entry = pendingLinks.remove(token.trim());
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) return null;
        return entry;
    }

    public PendingLink peekLinkToken(String token) {
        if (token == null || token.isBlank()) return null;
        PendingLink entry = pendingLinks.get(token.trim());
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) return null;
        return entry;
    }

    private void cleanup() {
        Instant now = Instant.now();
        loginCodes.entrySet().removeIf(e -> e.getValue().expiresAt().isBefore(now));
        pendingLinks.entrySet().removeIf(e -> e.getValue().expiresAt().isBefore(now));
    }
}
