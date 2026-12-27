package com.handcricket.arena.service;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OnlinePresenceService {

    private static final long ONLINE_WINDOW_SECONDS = 300; // 5 min
    private final Map<Long, Integer> activeWsCounts = new ConcurrentHashMap<>();
    private final Map<Long, Instant> lastSeenMap = new ConcurrentHashMap<>();

    public void markConnected(Long userId) {
        if (userId == null) return;
        activeWsCounts.merge(userId, 1, Integer::sum);
        lastSeenMap.put(userId, Instant.now());
    }

    public void markDisconnected(Long userId) {
        if (userId == null) return;
        activeWsCounts.computeIfPresent(userId, (k, v) -> v <= 1 ? null : v - 1);
        lastSeenMap.put(userId, Instant.now());
    }

    public void touch(Long userId) {
        if (userId == null) return;
        lastSeenMap.put(userId, Instant.now());
    }

    public void clearOnline(Long userId) {
        if (userId == null) return;
        activeWsCounts.remove(userId);
        lastSeenMap.remove(userId);
    }

    public boolean isOnline(Long userId, Instant dbLastActive) {
        if (userId == null) return false;
        if (activeWsCounts.getOrDefault(userId, 0) > 0) return true;
        Instant cutoff = Instant.now().minusSeconds(ONLINE_WINDOW_SECONDS);
        Instant mem = lastSeenMap.get(userId);
        if (mem != null && mem.isAfter(cutoff)) return true;
        return dbLastActive != null && dbLastActive.isAfter(cutoff);
    }
}
