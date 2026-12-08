package com.handcricket.arena.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SocialLoginRequest(
        @NotBlank(message = "Provider is required (e.g. GOOGLE, YAHOO, GITHUB)")
        String provider,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be a valid email format")
        String email,

        @NotBlank(message = "Name or username is required")
        String name
) {
}
