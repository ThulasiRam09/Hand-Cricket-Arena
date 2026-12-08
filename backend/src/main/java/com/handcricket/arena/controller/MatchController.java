package com.handcricket.arena.controller;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.PlayerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchService matchService;
    private final PlayerService playerService;

    public MatchController(MatchService matchService, PlayerService playerService) {
        this.matchService = matchService;
        this.playerService = playerService;
    }

    @GetMapping("/formats")
    public ResponseEntity<Map<String, Object>> getFormats() {
        return ResponseEntity.ok(Map.of(
                "oversOptions", List.of(1, 3, 5, 10, 20, 50),
                "wicketsOptions", List.of(1, 3, 5, 10),
                "modes", List.of("COMPUTER", "MULTIPLAYER"),
                "defaultOvers", 5,
                "defaultWickets", 10
        ));
    }

    @PostMapping
    public ResponseEntity<MatchResponse> createMatch(
            @Valid @RequestBody CreateMatchRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String username = (principal != null) ? principal.getUsername() : "Guest Player";

        MatchResponse response = matchService.createMatch(request, userId, username);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MatchResponse> getMatch(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        MatchResponse response = matchService.getMatchById(id, userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/code/{roomCode}")
    public ResponseEntity<MatchResponse> getMatchByRoomCode(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        MatchResponse response = matchService.getMatchByCode(roomCode, userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/join")
    public ResponseEntity<MatchResponse> joinMatchByCode(
            @Valid @RequestBody JoinMatchRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String username = (principal != null) ? principal.getUsername() : "Guest Player";

        MatchResponse response = matchService.joinMatch(request.roomCode(), userId, username);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<MatchResponse> joinMatchById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String username = (principal != null) ? principal.getUsername() : "Guest Player";

        MatchResponse match = matchService.getMatchById(id, userId);
        MatchResponse response = matchService.joinMatch(match.roomCode(), userId, username);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<MatchResponse> startMatch(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "true") Boolean hostBatsFirst,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        MatchResponse response = matchService.startMultiplayerMatch(id, userId, hostBatsFirst);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/move")
    public ResponseEntity<MoveResponse> submitMove(
            @PathVariable Long id,
            @Valid @RequestBody MoveRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        MoveResponse response = matchService.submitMoveComputer(id, userId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/scorecard")
    public ResponseEntity<ScorecardResponse> getScorecard(@PathVariable Long id) {
        ScorecardResponse response = matchService.getScorecard(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<List<MatchSummaryDto>> getMatchHistory(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        List<MatchSummaryDto> history = playerService.getUserMatches(principal.getId(), page, size);
        return ResponseEntity.ok(history);
    }
}
