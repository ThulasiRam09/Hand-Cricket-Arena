package com.handcricket.arena.controller;

import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.FriendService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    @PostMapping("/requests")
    public ResponseEntity<?> sendRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body
    ) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Long receiverId = body.get("receiverId") instanceof Number n ? n.longValue() : null;
        String username = body.get("username") instanceof String s ? s : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(friendService.sendFriendRequest(principal.getId(), receiverId, username));
    }

    @GetMapping("/requests")
    public ResponseEntity<?> getRequests(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(friendService.getRequests(principal.getId()));
    }

    @PostMapping("/requests/{id}/accept")
    public ResponseEntity<?> accept(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(friendService.acceptRequest(principal.getId(), id));
    }

    @PostMapping("/requests/{id}/reject")
    public ResponseEntity<?> reject(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(friendService.rejectRequest(principal.getId(), id));
    }

    @GetMapping
    public ResponseEntity<?> getFriends(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(friendService.getFriends(principal.getId()));
    }

    @DeleteMapping("/{friendId}")
    public ResponseEntity<?> removeFriend(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long friendId) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        friendService.removeFriend(principal.getId(), friendId);
        return ResponseEntity.ok(Map.of("message", "Friend removed successfully."));
    }
}
