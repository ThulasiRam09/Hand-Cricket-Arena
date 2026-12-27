package com.handcricket.arena.dto;

public record SmartNotificationDto(
        String type,
        String severity, // CRITICAL | HIGH | INFO | SUCCESS
        String title,
        String message
) {}
