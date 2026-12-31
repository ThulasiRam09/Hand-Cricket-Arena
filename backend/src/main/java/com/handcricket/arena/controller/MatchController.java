package com.handcricket.arena.controller;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.MultiplayerGameManager;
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
    private final MultiplayerGameManager multiplayerGameManager;
    private final PlayerService playerService;

    public MatchController(
            MatchService matchService,
            MultiplayerGameManager multiplayerGameManager,
            PlayerService playerService
    ) {
        this.matchService = matchService;
        this.multiplayerGameManager = multiplayerGameManager;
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
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (request.matchMode() == MatchMode.MULTIPLAYER && principal == null) {
            throw new UnauthorizedException("Sign in with an account to host a Friends Arena room. Guests can play against AI only.");
        }
        Long userId = (principal != null) ? principal.getId() : null;
        String username = (principal != null)
                ? principal.getUsername()
                : (request.playerName() != null && !request.playerName().isBlank() ? request.playerName().trim() : "Guest Player");
        String guestToken = resolveGuestToken(principal, request.guestToken(), guestIdHeader);

        MatchResponse response = matchService.createMatch(request, userId, username, guestToken);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MatchResponse> getMatch(
            @PathVariable Long id,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String guestToken = resolveGuestToken(principal, null, guestIdHeader);
        MatchResponse base = matchService.getMatchById(id, userId, guestToken);
        if (base.matchMode() == MatchMode.MULTIPLAYER && principal == null) {
            throw new UnauthorizedException("Sign in with an account to access Friends Arena matches.");
        }
        if (base.matchMode() == MatchMode.MULTIPLAYER && base.status() == com.handcricket.arena.game.MatchStatus.IN_PROGRESS) {
            Long myPlayerId = matchService.resolveCallerPlayerId(id, userId, guestToken);
            if (myPlayerId != null) {
                multiplayerGameManager.recordPlayerActivity(base.roomCode(), myPlayerId);
            }
            boolean myLocked = multiplayerGameManager.isMoveLockedByPlayer(base.roomCode(), myPlayerId);
            boolean oppLocked = multiplayerGameManager.isOpponentMoveLocked(base.roomCode(), myPlayerId);
            if (myLocked != base.myMoveLocked() || oppLocked != base.opponentMoveLocked()) {
                base = matchService.getMatchById(id, userId, guestToken, myLocked, oppLocked);
            }
        }
        return ResponseEntity.ok(base);
    }

    @GetMapping("/code/{roomCode}")
    public ResponseEntity<MatchResponse> getMatchByRoomCode(
            @PathVariable String roomCode,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String guestToken = resolveGuestToken(principal, null, guestIdHeader);
        MatchResponse base = matchService.getMatchByCode(roomCode, userId, guestToken);
        if (base.matchMode() == MatchMode.MULTIPLAYER && principal == null) {
            throw new UnauthorizedException("Sign in with an account to access Friends Arena matches.");
        }
        if (base.matchMode() == MatchMode.MULTIPLAYER && base.status() == com.handcricket.arena.game.MatchStatus.IN_PROGRESS) {
            Long myPlayerId = matchService.resolveCallerPlayerId(base.id(), userId, guestToken);
            if (myPlayerId != null) {
                multiplayerGameManager.recordPlayerActivity(base.roomCode(), myPlayerId);
            }
            boolean myLocked = multiplayerGameManager.isMoveLockedByPlayer(base.roomCode(), myPlayerId);
            boolean oppLocked = multiplayerGameManager.isOpponentMoveLocked(base.roomCode(), myPlayerId);
            if (myLocked != base.myMoveLocked() || oppLocked != base.opponentMoveLocked()) {
                base = matchService.getMatchByCode(roomCode, userId, guestToken, myLocked, oppLocked);
            }
        }
        return ResponseEntity.ok(base);
    }

    @PostMapping("/join")
    public ResponseEntity<MatchResponse> joinMatchByCode(
            @Valid @RequestBody JoinMatchRequest request,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
        }
        Long userId = principal.getId();
        String username = principal.getUsername();

        MatchResponse response = matchService.joinMatch(request.roomCode(), userId, username, null);
        // Notify host immediately in the waiting room over WebSocket
        MatchResponse broadcast = matchService.getMatchByCode(response.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(response.roomCode(), username + " joined the match!", broadcast);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<MatchResponse> joinMatchById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
        }
        Long userId = principal.getId();
        String username = principal.getUsername();

        MatchResponse match = matchService.getMatchById(id, userId, null);
        MatchResponse response = matchService.joinMatch(match.roomCode(), userId, username, null);
        MatchResponse broadcast = matchService.getMatchByCode(response.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(response.roomCode(), username + " joined the match!", broadcast);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<MatchResponse> startMatch(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "true") Boolean hostBatsFirst,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
        }
        Long userId = principal.getId();
        MatchResponse response = matchService.startMultiplayerMatch(id, userId, null, hostBatsFirst);
        // Broadcast match start so both players enter the live arena simultaneously
        MatchResponse broadcast = matchService.getMatchByCode(response.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(response.roomCode(), "Match started! Innings 1 is now LIVE!", broadcast);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/move")
    public ResponseEntity<MoveResponse> submitMove(
            @PathVariable Long id,
            @Valid @RequestBody MoveRequest request,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String guestToken = resolveGuestToken(principal, request.guestToken(), guestIdHeader);
        MatchResponse existing = matchService.getMatchById(id, userId, guestToken);

        if (existing.matchMode() == MatchMode.MULTIPLAYER) {
            if (principal == null) {
                throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
            }
            MatchResponse updated = multiplayerGameManager.submitMultiplayerMove(existing.roomCode(), userId, null, request);
            InningsDto latestInn = updated.innings().stream()
                    .filter(i -> i.inningsNumber() == updated.currentInnings())
                    .findFirst()
                    .orElse(null);
            DeliveryDto lastDelivery = null;
            if (latestInn != null && latestInn.deliveries() != null && !latestInn.deliveries().isEmpty()) {
                lastDelivery = latestInn.deliveries().get(latestInn.deliveries().size() - 1);
            } else if (updated.currentInnings() > 1) {
                InningsDto prevInn = updated.innings().stream()
                        .filter(i -> i.inningsNumber() == updated.currentInnings() - 1)
                        .findFirst()
                        .orElse(null);
                if (prevInn != null && prevInn.deliveries() != null && !prevInn.deliveries().isEmpty()) {
                    lastDelivery = prevInn.deliveries().get(prevInn.deliveries().size() - 1);
                }
            }
            return ResponseEntity.ok(new MoveResponse(
                    updated.id(),
                    updated.currentInnings(),
                    lastDelivery != null ? lastDelivery.deliveryNumber() : 0,
                    lastDelivery != null ? lastDelivery.batterNumber() : request.number(),
                    lastDelivery != null ? lastDelivery.opponentNumber() : 0,
                    lastDelivery != null ? lastDelivery.runsScored() : 0,
                    lastDelivery != null && lastDelivery.isWicket(),
                    lastDelivery != null ? lastDelivery.commentary() : "Move locked in!",
                    latestInn != null ? latestInn.oversNotation() : "0.0",
                    latestInn != null ? latestInn.totalRuns() : 0,
                    latestInn != null ? latestInn.wicketsLost() : 0,
                    false,
                    updated.status() == com.handcricket.arena.game.MatchStatus.COMPLETED,
                    updated.resultSummary(),
                    updated
            ));
        }

        MoveResponse response = matchService.submitMoveComputer(id, userId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/forfeit")
    public ResponseEntity<MatchResponse> forfeitMatch(
            @PathVariable Long id,
            @RequestHeader(value = "X-Guest-Id", required = false) String guestIdHeader,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = (principal != null) ? principal.getId() : null;
        String guestToken = resolveGuestToken(principal, null, guestIdHeader);
        MatchResponse existing = matchService.getMatchById(id, userId, guestToken);
        if (existing.matchMode() == MatchMode.MULTIPLAYER && principal == null) {
            throw new UnauthorizedException("Sign in with an account to access Friends Arena matches.");
        }
        MatchResponse completed = matchService.forfeitMatch(id, userId, guestToken);
        if (completed.matchMode() == MatchMode.MULTIPLAYER) {
            MatchResponse broadcast = matchService.getMatchByCode(completed.roomCode(), null, null);
            multiplayerGameManager.broadcastMatchCompleted(completed.roomCode(), completed.resultSummary(), broadcast);
        }
        return ResponseEntity.ok(completed);
    }

    @PostMapping("/{id}/rematch/request")
    public ResponseEntity<Map<String, Object>> requestRematch(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
        }
        return ResponseEntity.ok(multiplayerGameManager.requestRematch(id, principal.getId(), null));
    }

    @PostMapping("/{id}/rematch/respond")
    public ResponseEntity<Map<String, Object>> respondRematch(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena.");
        }
        boolean accept = body != null && Boolean.TRUE.equals(body.get("accept"));
        return ResponseEntity.ok(multiplayerGameManager.respondRematch(id, principal.getId(), null, accept));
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
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String mode,
            @RequestParam(required = false) String result,
            @RequestParam(required = false) String format,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        java.time.Instant fromInst = parseInstant(from);
        java.time.Instant toInst = parseInstant(to);
        List<MatchSummaryDto> history = playerService.getUserMatchesFiltered(principal.getId(), page, size, mode, result, format, fromInst, toInst);
        return ResponseEntity.ok(history);
    }

    private java.time.Instant parseInstant(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            if (raw.length() == 10) {
                return java.time.LocalDate.parse(raw).atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
            }
            return java.time.Instant.parse(raw);
        } catch (Exception ex) {
            return null;
        }
    }

    private String resolveGuestToken(UserPrincipal principal, String bodyGuestToken, String headerGuestToken) {
        if (principal != null) return null;
        if (bodyGuestToken != null && !bodyGuestToken.isBlank()) return bodyGuestToken.trim();
        if (headerGuestToken != null && !headerGuestToken.isBlank()) return headerGuestToken.trim();
        return null;
    }
}
