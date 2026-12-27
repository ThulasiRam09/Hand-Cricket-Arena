package com.handcricket.arena.notification;

import com.handcricket.arena.entity.User;
import com.handcricket.arena.entity.UserNotification;
import com.handcricket.arena.repository.UserNotificationRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {

    private final UserNotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(UserNotificationRepository notificationRepository, SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public void createAndPush(User user, String type, String title, String message, String actionUrl) {
        if (user == null) return;
        UserNotification saved = notificationRepository.save(new UserNotification(user, type, title, message, actionUrl));
        try {
            messagingTemplate.convertAndSend("/topic/user/" + user.getId() + "/notifications", toDto(saved));
        } catch (Exception ignored) {}
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listForUser(Long userId) {
        List<Map<String, Object>> items = notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(this::toDto).toList();
        long unread = notificationRepository.countByUserIdAndReadFalse(userId);
        return Map.of("items", items, "unreadCount", unread);
    }

    @Transactional
    public void markRead(Long userId, Long notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            if (n.getUser().getId().equals(userId)) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<UserNotification> items = notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId);
        for (UserNotification n : items) {
            if (!n.isRead()) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        }
    }

    private Map<String, Object> toDto(UserNotification n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId());
        m.put("type", n.getType());
        m.put("title", n.getTitle());
        m.put("message", n.getMessage());
        m.put("actionUrl", n.getActionUrl());
        m.put("read", n.isRead());
        m.put("createdAt", n.getCreatedAt());
        return m;
    }
}
