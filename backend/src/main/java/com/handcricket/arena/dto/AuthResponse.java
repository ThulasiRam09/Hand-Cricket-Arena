package com.handcricket.arena.dto;

public record AuthResponse(
        String token,
        String tokenType,
        Long userId,
        String username,
        String email,
        String role,
        boolean emailVerified,
        boolean requiresVerification
) {
    public AuthResponse(String token, Long userId, String username, String email, String role) {
        this(token, "Bearer", userId, username, email, role, true, false);
    }

    public AuthResponse(String token, Long userId, String username, String email, String role, boolean emailVerified, boolean requiresVerification) {
        this(token, "Bearer", userId, username, email, role, emailVerified, requiresVerification);
    }
}
