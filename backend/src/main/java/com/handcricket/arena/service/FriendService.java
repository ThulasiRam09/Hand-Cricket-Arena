package com.handcricket.arena.service;

import com.handcricket.arena.email.EmailTemplateBuilder;
import com.handcricket.arena.email.TransactionalEmailService;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.notification.NotificationService;
import com.handcricket.arena.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class FriendService {

    private final UserRepository userRepository;
    private final FriendRequestRepository requestRepository;
    private final FriendshipRepository friendshipRepository;
    private final PlayerStatisticsRepository statsRepository;
    private final MatchInvitationRepository invitationRepository;
    private final MatchRepository matchRepository;
    private final OnlinePresenceService presenceService;
    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationService notificationService;
    private final TransactionalEmailService emailService;
    private final EmailTemplateBuilder emailTemplates;

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    public FriendService(
            UserRepository userRepository,
            FriendRequestRepository requestRepository,
            FriendshipRepository friendshipRepository,
            PlayerStatisticsRepository statsRepository,
            MatchInvitationRepository invitationRepository,
            MatchRepository matchRepository,
            OnlinePresenceService presenceService,
            SimpMessagingTemplate messagingTemplate,
            NotificationService notificationService,
            TransactionalEmailService emailService,
            EmailTemplateBuilder emailTemplates
    ) {
        this.userRepository = userRepository;
        this.requestRepository = requestRepository;
        this.friendshipRepository = friendshipRepository;
        this.statsRepository = statsRepository;
        this.invitationRepository = invitationRepository;
        this.matchRepository = matchRepository;
        this.presenceService = presenceService;
        this.messagingTemplate = messagingTemplate;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.emailTemplates = emailTemplates;
    }

    @Transactional
    public Map<String, Object> sendFriendRequest(Long senderId, Long receiverId, String receiverUsername) {
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("Sender not found"));
        User receiver;
        if (receiverId != null) {
            receiver = userRepository.findById(receiverId)
                    .orElseThrow(() -> new ResourceNotFoundException("Target player not found"));
        } else if (receiverUsername != null && !receiverUsername.isBlank()) {
            receiver = userRepository.findByUsername(receiverUsername.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Player '" + receiverUsername + "' not found"));
        } else {
            throw new BadRequestException("receiverId or username is required.");
        }

        if (sender.getId().equals(receiver.getId())) {
            throw new BadRequestException("You cannot send a friend request to yourself.");
        }
        if (friendshipRepository.existsByUserIdAndFriendId(sender.getId(), receiver.getId())) {
            throw new BadRequestException("You are already friends with " + receiver.getDisplayName() + ".");
        }
        if (requestRepository.findPendingBetween(sender.getId(), receiver.getId()).isPresent()) {
            throw new BadRequestException("A pending friend request already exists between you two.");
        }

        FriendRequest req = requestRepository.save(new FriendRequest(sender, receiver));
        Map<String, Object> dto = toRequestDto(req);

        messagingTemplate.convertAndSend("/topic/user/" + receiver.getId() + "/notifications", Map.of(
                "type", "FRIEND_REQUEST",
                "from", sender.getDisplayName(),
                "requestId", req.getId(),
                "timestamp", Instant.now().toString()
        ));

        notificationService.createAndPush(receiver, "FRIEND_REQUEST", "New Friend Request",
                sender.getDisplayName() + " sent you a friend request.", "/friends");
        if (receiver.isEmailNotificationsEnabled()) {
            emailService.sendAsync(receiver.getEmail(), "New friend request on HandCricket Arena",
                    emailTemplates.friendRequest(receiver.getDisplayName(), sender.getDisplayName(), frontendUrl.replaceAll("/+$", "") + "/friends"),
                    "FRIEND_REQUEST");
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRequests(Long userId) {
        List<Map<String, Object>> incoming = requestRepository
                .findByReceiverIdAndStatusOrderByCreatedAtDesc(userId, FriendRequestStatus.PENDING)
                .stream().map(this::toRequestDto).toList();
        List<Map<String, Object>> outgoing = requestRepository
                .findBySenderIdAndStatusOrderByCreatedAtDesc(userId, FriendRequestStatus.PENDING)
                .stream().map(this::toRequestDto).toList();
        return Map.of("incoming", incoming, "outgoing", outgoing);
    }

    @Transactional
    public Map<String, Object> acceptRequest(Long userId, Long requestId) {
        FriendRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));
        if (!req.getReceiver().getId().equals(userId)) {
            throw new BadRequestException("You are not authorized to accept this request.");
        }
        if (req.getStatus() != FriendRequestStatus.PENDING) {
            throw new BadRequestException("Friend request is already " + req.getStatus());
        }
        req.setStatus(FriendRequestStatus.ACCEPTED);
        req.setRespondedAt(Instant.now());
        requestRepository.save(req);

        if (!friendshipRepository.existsByUserIdAndFriendId(req.getSender().getId(), req.getReceiver().getId())) {
            friendshipRepository.save(new Friendship(req.getSender(), req.getReceiver()));
        }
        if (!friendshipRepository.existsByUserIdAndFriendId(req.getReceiver().getId(), req.getSender().getId())) {
            friendshipRepository.save(new Friendship(req.getReceiver(), req.getSender()));
        }

        return toRequestDto(req);
    }

    @Transactional
    public Map<String, Object> rejectRequest(Long userId, Long requestId) {
        FriendRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));
        if (!req.getReceiver().getId().equals(userId)) {
            throw new BadRequestException("You are not authorized to reject this request.");
        }
        req.setStatus(FriendRequestStatus.REJECTED);
        req.setRespondedAt(Instant.now());
        requestRepository.save(req);
        return toRequestDto(req);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getFriends(Long userId) {
        return friendshipRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(fs -> {
            User f = fs.getFriend();
            PlayerStatistics stats = statsRepository.findByUserId(f.getId()).orElseGet(() -> new PlayerStatistics(f));
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", f.getId());
            m.put("username", f.getUsername());
            m.put("displayName", f.getDisplayName());
            m.put("avatarUrl", f.getAvatarUrl());
            m.put("online", presenceService.isOnline(f.getId(), f.getLastActiveAt()));
            m.put("matchesWon", stats.getMatchesWon());
            m.put("matchesPlayed", stats.getMatchesPlayed());
            m.put("winPercentage", stats.getWinPercentage());
            m.put("totalRuns", stats.getTotalRuns());
            m.put("friendsSince", fs.getCreatedAt());
            return m;
        }).toList();
    }

    @Transactional
    public void removeFriend(Long userId, Long friendId) {
        friendshipRepository.deleteByUserIdAndFriendId(userId, friendId);
        friendshipRepository.deleteByUserIdAndFriendId(friendId, userId);
    }

    @Transactional
    public Map<String, Object> inviteFriendToRoom(Long senderId, String roomCode, Long friendId) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + normalizedCode));
        User sender = userRepository.findById(senderId).orElseThrow();
        User receiver = userRepository.findById(friendId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend not found"));

        boolean senderInRoom = match.getPlayers().stream()
                .anyMatch(p -> p.getUser() != null && p.getUser().getId().equals(senderId));
        if (!senderInRoom) {
            throw new BadRequestException("Only room participants can invite friends.");
        }

        if (invitationRepository.existsByMatchIdAndReceiverIdAndStatus(match.getId(), friendId, InvitationStatus.PENDING)) {
            return Map.of("message", "Invitation already sent.", "roomCode", normalizedCode);
        }

        MatchInvitation inv = invitationRepository.save(new MatchInvitation(match, normalizedCode, sender, receiver));
        Map<String, Object> dto = toInvitationDto(inv);
        messagingTemplate.convertAndSend("/topic/user/" + friendId + "/notifications", Map.of(
                "type", "MATCH_INVITE",
                "invitationId", inv.getId(),
                "roomCode", normalizedCode,
                "from", sender.getDisplayName(),
                "formatType", match.getFormatType().name(),
                "timestamp", Instant.now().toString()
        ));
        notificationService.createAndPush(receiver, "MATCH_INVITE", "Match Invitation",
                sender.getDisplayName() + " challenged you! Room " + normalizedCode, "/room/" + normalizedCode);
        if (receiver.isEmailNotificationsEnabled()) {
            emailService.sendAsync(receiver.getEmail(), sender.getDisplayName() + " invited you to play HandCricket Arena!",
                    emailTemplates.invite(receiver.getDisplayName(), sender.getDisplayName(), normalizedCode, frontendUrl.replaceAll("/+$", "") + "/room/" + normalizedCode),
                    "MATCH_INVITE");
        }
        return dto;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPendingInvitations(Long userId) {
        return invitationRepository
                .findByReceiverIdAndStatusOrderByCreatedAtDesc(userId, InvitationStatus.PENDING)
                .stream().map(this::toInvitationDto).toList();
    }

    @Transactional
    public Map<String, Object> respondInvitation(Long userId, Long invitationId, boolean accept) {
        MatchInvitation inv = invitationRepository.findById(invitationId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
        if (!inv.getReceiver().getId().equals(userId)) {
            throw new BadRequestException("Not authorized to respond to this invitation.");
        }
        inv.setStatus(accept ? InvitationStatus.ACCEPTED : InvitationStatus.DECLINED);
        invitationRepository.save(inv);
        return toInvitationDto(inv);
    }

    private Map<String, Object> toRequestDto(FriendRequest r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("status", r.getStatus().name());
        m.put("senderId", r.getSender().getId());
        m.put("senderUsername", r.getSender().getUsername());
        m.put("senderDisplayName", r.getSender().getDisplayName());
        m.put("senderAvatar", r.getSender().getAvatarUrl());
        m.put("receiverId", r.getReceiver().getId());
        m.put("receiverUsername", r.getReceiver().getUsername());
        m.put("receiverDisplayName", r.getReceiver().getDisplayName());
        m.put("createdAt", r.getCreatedAt());
        return m;
    }

    private Map<String, Object> toInvitationDto(MatchInvitation inv) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", inv.getId());
        m.put("roomCode", inv.getRoomCode());
        m.put("matchId", inv.getMatch().getId());
        m.put("formatType", inv.getMatch().getFormatType().name());
        m.put("oversLimit", inv.getMatch().getOversLimit());
        m.put("wicketsLimit", inv.getMatch().getWicketsLimit());
        m.put("senderId", inv.getSender().getId());
        m.put("senderName", inv.getSender().getDisplayName());
        m.put("status", inv.getStatus().name());
        m.put("createdAt", inv.getCreatedAt());
        return m;
    }
}
