package com.handcricket.arena.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        String username,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 60, message = "Password must be at least 6 characters")
        String password,

        @Size(max = 100, message = "Full name cannot exceed 100 characters")
        String fullName
) {
    public RegisterRequest(String username, String email, String password) {
        this(username, email, password, null);
    }
}
