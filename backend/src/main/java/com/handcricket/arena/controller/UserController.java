package com.handcricket.arena.controller;

import com.handcricket.arena.entity.PlayerStatistics;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.repository.FriendshipRepository;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.OnlinePresenceService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PlayerStatisticsRepository statsRepository;
    private final FriendshipRepository friendshipRepository;
    private final OnlinePresenceService presenceService;

    public UserController(
            UserRepository userRepository,
            PlayerStatisticsRepository statsRepository,
            FriendshipRepository friendshipRepository,
            OnlinePresenceService presenceService
    ) {
        this.userRepository = userRepository;
        this.statsRepository = statsRepository;
        this.friendshipRepository = friendshipRepository;
        this.presenceService = presenceService;
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMe(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        PlayerStatistics stats = statsRepository.findByUserId(user.getId()).orElseGet(() -> new PlayerStatistics(user));
        presenceService.touch(user.getId());
        return ResponseEntity.ok(toUserMap(user, stats, true));
    }

    @PutMapping("/me")
    @Transactional
    public ResponseEntity<?> updateMe(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, String> body
    ) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (body.containsKey("username")) {
            String u = body.get("username");
            if (u != null && !u.isBlank()) {
                String clean = u.trim();
                if (clean.length() < 3 || clean.length() > 30) {
                    throw new BadRequestException("Username must be between 3 and 30 characters.");
                }
                if (!user.getUsername().equalsIgnoreCase(clean) && userRepository.existsByUsernameIgnoreCase(clean)) {
                    throw new BadRequestException("Username '" + clean + "' is already taken.");
                }
                user.setUsername(clean);
            }
        }
        if (body.containsKey("fullName")) {
            String fn = body.get("fullName");
            user.setFullName(fn == null ? null : fn.trim().substring(0, Math.min(fn.trim().length(), 100)));
        }
        if (body.containsKey("displayName")) {
            String dn = body.get("displayName");
            if (dn != null && !dn.isBlank()) {
                user.setDisplayName(dn.trim().substring(0, Math.min(dn.trim().length(), 60)));
            }
        }
        if (body.containsKey("avatarUrl")) {
            String av = body.get("avatarUrl");
            user.setAvatarUrl(av == null || av.isBlank() ? null : av.trim().substring(0, Math.min(av.trim().length(), 500)));
        }
        if (body.containsKey("preferredTheme")) {
            String th = body.get("preferredTheme");
            if (th != null && (th.equalsIgnoreCase("DARK") || th.equalsIgnoreCase("LIGHT"))) {
                user.setPreferredTheme(th.toUpperCase());
            }
        }
        if (body.containsKey("emailNotificationsEnabled")) {
            user.setEmailNotificationsEnabled(Boolean.parseBoolean(String.valueOf(body.get("emailNotificationsEnabled"))));
        }
        user.setLastActiveAt(Instant.now());
        User saved = userRepository.save(user);
        PlayerStatistics stats = statsRepository.findByUserId(saved.getId()).orElseGet(() -> new PlayerStatistics(saved));
        return ResponseEntity.ok(toUserMap(saved, stats, true));
    }

    @GetMapping("/search")
    @Transactional(readOnly = true)
    public ResponseEntity<?> search(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(name = "username", defaultValue = "") String query
    ) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        String trimmed = query == null ? "" : query.trim();
        if (trimmed.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        List<User> found = userRepository.searchByUsernameOrDisplayName(trimmed);
        List<Map<String, Object>> results = found.stream()
                .filter(u -> !u.getId().equals(principal.getId()))
                .limit(20)
                .map(u -> {
                    PlayerStatistics stats = statsRepository.findByUserId(u.getId()).orElseGet(() -> new PlayerStatistics(u));
                    Map<String, Object> m = toUserMap(u, stats, false);
                    m.put("online", presenceService.isOnline(u.getId(), u.getLastActiveAt()));
                    m.put("isFriend", friendshipRepository.existsByUserIdAndFriendId(principal.getId(), u.getId()));
                    return m;
                }).toList();
        return ResponseEntity.ok(results);
    }

    @GetMapping("/{id}/profile")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getPublicProfile(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        PlayerStatistics stats = statsRepository.findByUserId(id).orElseGet(() -> new PlayerStatistics(user));
        Map<String, Object> m = toUserMap(user, stats, false);
        m.put("online", presenceService.isOnline(user.getId(), user.getLastActiveAt()));
        return ResponseEntity.ok(m);
    }

    private Map<String, Object> toUserMap(User user, PlayerStatistics stats, boolean includePrivate) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", user.getId());
        m.put("username", user.getUsername());
        m.put("displayName", user.getDisplayName());
        m.put("fullName", user.getFullName());
        m.put("avatarUrl", user.getAvatarUrl());
        m.put("preferredTheme", user.getPreferredTheme());
        m.put("memberSince", user.getCreatedAt());
        if (includePrivate) {
            m.put("email", user.getEmail());
            m.put("emailVerified", user.isEmailVerified());
            m.put("hasPassword", user.isHasPassword());
            m.put("emailNotificationsEnabled", user.isEmailNotificationsEnabled());
        }
        m.put("matchesPlayed", stats.getMatchesPlayed());
        m.put("matchesWon", stats.getMatchesWon());
        m.put("matchesLost", stats.getMatchesLost());
        m.put("matchesTied", stats.getMatchesTied());
        m.put("winPercentage", stats.getWinPercentage());
        m.put("totalRuns", stats.getTotalRuns());
        m.put("totalWickets", stats.getTotalWickets());
        m.put("highestScore", stats.getHighestScore());
        m.put("currentWinStreak", stats.getCurrentWinStreak());
        m.put("longestWinStreak", stats.getLongestWinStreak());
        m.put("favoriteMode", stats.getFavoriteMode());
        m.put("aiMatchesPlayed", stats.getAiMatchesPlayed());
        m.put("aiMatchesWon", stats.getAiMatchesWon());
        m.put("friendMatchesPlayed", stats.getFriendMatchesPlayed());
        m.put("friendMatchesWon", stats.getFriendMatchesWon());
        return m;
    }
}
