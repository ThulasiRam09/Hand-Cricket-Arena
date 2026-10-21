package com.handcricket.arena.controller;

import com.handcricket.arena.dto.LeaderboardDto;
import com.handcricket.arena.dto.MatchSummaryDto;
import com.handcricket.arena.dto.UserProfileDto;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.PlayerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping
public class PlayerController {

    private final PlayerService playerService;

    public PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @GetMapping("/api/players/me")
    public ResponseEntity<UserProfileDto> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(playerService.getUserProfile(principal.getId()));
    }

    @GetMapping("/api/players/me/statistics")
    public ResponseEntity<UserProfileDto> getStatistics(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(playerService.getUserProfile(principal.getId()));
    }

    @GetMapping("/api/players/me/matches")
    public ResponseEntity<List<MatchSummaryDto>> getMyMatches(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(playerService.getUserMatches(principal.getId(), page, size));
    }

    @GetMapping("/api/leaderboard")
    public ResponseEntity<List<LeaderboardDto>> getLeaderboard(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(playerService.getLeaderboard(page, size));
    }
}
