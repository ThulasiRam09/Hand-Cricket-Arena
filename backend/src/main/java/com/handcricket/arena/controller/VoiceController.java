package com.handcricket.arena.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

/**
 * Provides STUN and optional TURN ICE server configuration for WebRTC peer connections.
 * TURN credentials are read exclusively from backend environment variables.
 */
@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    @Value("${app.webrtc.stun-urls:stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302}")
    private String stunUrls;

    @Value("${app.webrtc.turn-urls:}")
    private String turnUrls;

    @Value("${app.webrtc.turn-username:}")
    private String turnUsername;

    @Value("${app.webrtc.turn-credential:}")
    private String turnCredential;

    @GetMapping("/ice-servers")
    public ResponseEntity<Map<String, Object>> getIceServers() {
        List<Map<String, Object>> iceServers = new ArrayList<>();

        List<String> stuns = Arrays.stream(stunUrls.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        if (!stuns.isEmpty()) {
            iceServers.add(Map.of("urls", stuns));
        }

        boolean turnConfigured = false;
        if (turnUrls != null && !turnUrls.isBlank()) {
            List<String> turns = Arrays.stream(turnUrls.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
            if (!turns.isEmpty()) {
                Map<String, Object> turnEntry = new LinkedHashMap<>();
                turnEntry.put("urls", turns);
                if (turnUsername != null && !turnUsername.isBlank()) {
                    turnEntry.put("username", turnUsername);
                }
                if (turnCredential != null && !turnCredential.isBlank()) {
                    turnEntry.put("credential", turnCredential);
                }
                iceServers.add(turnEntry);
                turnConfigured = true;
            }
        }

        return ResponseEntity.ok(Map.of(
                "iceServers", iceServers,
                "turnConfigured", turnConfigured
        ));
    }
}
