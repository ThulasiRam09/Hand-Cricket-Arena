package com.handcricket.arena.controller;

import com.handcricket.arena.dto.CreateMatchRequest;
import com.handcricket.arena.dto.JoinMatchRequest;
import com.handcricket.arena.dto.MatchResponse;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import com.handcricket.arena.game.MatchStatus;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.ChatService;
import com.handcricket.arena.service.FriendService;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.MultiplayerGameManager;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final MatchService matchService;
    private final MultiplayerGameManager multiplayerGameManager;
    private final FriendService friendService;
    private final ChatService chatService;

    public RoomController(
            MatchService matchService,
            MultiplayerGameManager multiplayerGameManager,
            FriendService friendService,
            ChatService chatService
    ) {
        this.matchService = matchService;
        this.multiplayerGameManager = multiplayerGameManager;
        this.friendService = friendService;
        this.chatService = chatService;
    }

    @PostMapping
    public ResponseEntity<MatchResponse> createRoom(
            @RequestBody CreateMatchRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        Long userId = auth.getId();
        String username = auth.getUsername();

        CreateMatchRequest mpReq = new CreateMatchRequest(
                MatchMode.MULTIPLAYER,
                request.formatType() != null ? request.formatType() : FormatType.OVERS,
                request.oversLimit(),
                request.wicketsLimit(),
                request.userBatsFirst(),
                null,
                username,
                null,
                request.inningsCount(),
                null,
                request.voiceChatEnabled()
        );
        MatchResponse created = matchService.createMatch(mpReq, userId, username, null);
        chatService.sendSystemMessage(created.roomCode(), "Room " + created.roomCode() + " created! Share the code to challenge a friend.");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/join")
    public ResponseEntity<MatchResponse> joinRoom(
            @RequestBody JoinMatchRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        Long userId = auth.getId();
        String username = auth.getUsername();

        MatchResponse joined = matchService.joinMatch(request.roomCode(), userId, username, null);
        MatchResponse broadcast = matchService.getMatchByCode(joined.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(joined.roomCode(), username + " joined the room!", broadcast);
        chatService.sendSystemMessage(joined.roomCode(), username + " joined the room!");
        return ResponseEntity.ok(joined);
    }

    @GetMapping("/invitations")
    public ResponseEntity<?> getInvitations(@AuthenticationPrincipal UserPrincipal principal) {
        UserPrincipal auth = requireAuthenticated(principal);
        return ResponseEntity.ok(friendService.getPendingInvitations(auth.getId()));
    }

    @PostMapping("/invitations/{id}/respond")
    public ResponseEntity<?> respondInvitation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        boolean accept = Boolean.TRUE.equals(body.get("accept"));
        return ResponseEntity.ok(friendService.respondInvitation(auth.getId(), id, accept));
    }

    @GetMapping("/{roomCode}")
    public ResponseEntity<MatchResponse> getRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        return ResponseEntity.ok(matchService.getMatchByCode(roomCode, auth.getId(), null));
    }

    @PostMapping("/{roomCode}/ready")
    public ResponseEntity<MatchResponse> toggleReady(
            @PathVariable String roomCode,
            @RequestBody(required = false) Map<String, Boolean> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        boolean ready = body == null || !Boolean.FALSE.equals(body.get("ready"));
        MatchResponse updated = matchService.toggleReady(roomCode, auth.getId(), null, ready);
        MatchResponse broadcast = matchService.getMatchByCode(updated.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(updated.roomCode(), ready ? "Player marked ready!" : "Player unready.", broadcast);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{roomCode}/start")
    public ResponseEntity<MatchResponse> startRoom(
            @PathVariable String roomCode,
            @RequestParam(required = false, defaultValue = "true") Boolean hostBatsFirst,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        MatchResponse room = matchService.getMatchByCode(roomCode, auth.getId(), null);
        MatchResponse started = matchService.startMultiplayerMatch(room.id(), auth.getId(), null, hostBatsFirst);
        MatchResponse broadcast = matchService.getMatchByCode(started.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(started.roomCode(), "Match started! Innings 1 is now LIVE!", broadcast);
        chatService.sendSystemMessage(started.roomCode(), "🏏 Match started! Good luck to both players!");
        return ResponseEntity.ok(started);
    }

    @PostMapping("/{roomCode}/toss")
    public ResponseEntity<MatchResponse> performToss(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        MatchResponse updated = matchService.performToss(roomCode, auth.getId(), null);
        String winnerName = updated.players().stream()
                .filter(p -> p.id().equals(updated.tossWinnerPlayerId()))
                .map(p -> p.playerName())
                .findFirst().orElse("Player");
        MatchResponse broadcast = matchService.getMatchByCode(updated.roomCode(), null, null);
        multiplayerGameManager.broadcastTossResult(updated.roomCode(), winnerName + " won the toss! Choose Bat or Bowl.", updated.tossWinnerPlayerId(), broadcast);
        chatService.sendSystemMessage(updated.roomCode(), "🪙 " + winnerName + " won the toss!");
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{roomCode}/toss/decision")
    public ResponseEntity<MatchResponse> submitTossDecision(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        String decision = body != null ? body.get("decision") : null;
        MatchResponse started = matchService.submitTossDecision(roomCode, auth.getId(), null, decision);
        MatchResponse broadcast = matchService.getMatchByCode(started.roomCode(), null, null);
        multiplayerGameManager.broadcastRoomUpdate(started.roomCode(), "Toss decision locked — Innings 1 is LIVE!", broadcast);
        chatService.sendSystemMessage(started.roomCode(), "🏏 Toss decision made (" + (decision != null ? decision.toUpperCase() : "") + "). Match started!");
        return ResponseEntity.ok(started);
    }

    @PostMapping("/{roomCode}/leave")
    public ResponseEntity<?> leaveRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        MatchResponse room = matchService.getMatchByCode(roomCode, auth.getId(), null);
        if (room.status() == MatchStatus.IN_PROGRESS) {
            MatchResponse completed = matchService.forfeitMatch(room.id(), auth.getId(), null);
            MatchResponse broadcast = matchService.getMatchByCode(room.roomCode(), null, null);
            multiplayerGameManager.broadcastMatchCompleted(room.roomCode(), completed.resultSummary(), broadcast);
            chatService.sendSystemMessage(room.roomCode(), "Player left the match. " + completed.resultSummary());
            return ResponseEntity.ok(completed);
        }
        return ResponseEntity.ok(Map.of("message", "Left room " + room.roomCode()));
    }

    @PostMapping("/{roomCode}/invite")
    public ResponseEntity<?> inviteFriend(
            @PathVariable String roomCode,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        Long friendId = body.get("friendId") instanceof Number n ? n.longValue() : null;
        if (friendId == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "friendId is required"));
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(friendService.inviteFriendToRoom(auth.getId(), roomCode, friendId));
    }

    @GetMapping("/{roomCode}/chat")
    public ResponseEntity<?> getChatHistory(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        return ResponseEntity.ok(chatService.getRoomMessages(roomCode, auth.getId(), null));
    }

    @PostMapping("/{roomCode}/chat")
    public ResponseEntity<?> sendChatMessageHttp(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserPrincipal auth = requireAuthenticated(principal);
        String content = body != null ? body.get("content") : "";
        return ResponseEntity.ok(chatService.sendUserMessage(roomCode, auth.getId(), null, content));
    }

    private UserPrincipal requireAuthenticated(UserPrincipal principal) {
        if (principal == null) {
            throw new UnauthorizedException("Sign in with an account to play in Friends Arena. Guest accounts can only play against AI.");
        }
        return principal;
    }
}
