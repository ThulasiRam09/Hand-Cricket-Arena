package com.handcricket.arena.service;

import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.repository.ChatMessageRepository;
import com.handcricket.arena.repository.MatchRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ChatService {

    private static final int MAX_LEN = 300;
    private static final int RATE_LIMIT_COUNT = 5;
    private static final long RATE_LIMIT_WINDOW_MS = 5000;

    private final MatchRepository matchRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final MatchService matchService;
    private final SimpMessagingTemplate messagingTemplate;

    private final Map<String, Deque<Long>> rateBuckets = new ConcurrentHashMap<>();

    public ChatService(
            MatchRepository matchRepository,
            ChatMessageRepository chatMessageRepository,
            MatchService matchService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.matchRepository = matchRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.matchService = matchService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Map<String, Object> sendUserMessage(String roomCode, Long userId, String guestToken, String rawContent) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + normalizedCode));

        MatchPlayer player = matchService.findMatchPlayer(match, userId, guestToken);
        if (player == null) {
            throw new UnauthorizedException("Only room participants can send chat messages.");
        }

        String senderKey = (userId != null ? "u:" + userId : "g:" + guestToken) + ":" + normalizedCode;
        enforceRateLimit(senderKey);

        String clean = sanitize(rawContent);
        if (clean.isEmpty()) {
            throw new BadRequestException("Message cannot be empty.");
        }

        User senderUser = player.getUser();
        ChatMessage entity = new ChatMessage(
                match,
                normalizedCode,
                senderUser,
                player.getPlayerName(),
                senderUser != null ? senderUser.getAvatarUrl() : null,
                clean,
                ChatMessageType.USER
        );
        ChatMessage saved = chatMessageRepository.save(entity);
        Map<String, Object> dto = toDto(saved);
        messagingTemplate.convertAndSend("/topic/chat/" + normalizedCode, dto);
        return dto;
    }

    @Transactional
    public void sendSystemMessage(String roomCode, String content) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        matchRepository.findByRoomCode(normalizedCode).ifPresent(match -> {
            ChatMessage saved = chatMessageRepository.save(new ChatMessage(
                    match, normalizedCode, null, "Arena Umpire", null, sanitize(content), ChatMessageType.SYSTEM
            ));
            messagingTemplate.convertAndSend("/topic/chat/" + normalizedCode, toDto(saved));
        });
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRoomMessages(String roomCode, Long userId, String guestToken) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + normalizedCode));
        if (matchService.findMatchPlayer(match, userId, guestToken) == null) {
            throw new UnauthorizedException("Only room participants can view chat history.");
        }
        return chatMessageRepository.findTop100ByRoomCodeOrderByCreatedAtAsc(normalizedCode)
                .stream().map(this::toDto).toList();
    }

    private void enforceRateLimit(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = rateBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && now - timestamps.peekFirst() > RATE_LIMIT_WINDOW_MS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= RATE_LIMIT_COUNT) {
                throw new BadRequestException("Sending messages too fast. Please wait a moment.");
            }
            timestamps.addLast(now);
        }
    }

    private String sanitize(String input) {
        if (input == null) return "";
        String trimmed = input.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "").trim();
        trimmed = trimmed.replace("<", "&lt;").replace(">", "&gt;");
        if (trimmed.length() > MAX_LEN) {
            trimmed = trimmed.substring(0, MAX_LEN);
        }
        return trimmed;
    }

    private Map<String, Object> toDto(ChatMessage m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("roomCode", m.getRoomCode());
        map.put("senderId", m.getSender() != null ? m.getSender().getId() : null);
        map.put("senderName", m.getSenderName());
        map.put("senderAvatar", m.getSenderAvatar());
        map.put("content", m.getContent());
        map.put("messageType", m.getMessageType().name());
        map.put("createdAt", m.getCreatedAt() != null ? m.getCreatedAt().toString() : Instant.now().toString());
        return map;
    }
}
