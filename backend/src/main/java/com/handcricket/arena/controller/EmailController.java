package com.handcricket.arena.controller;

import com.handcricket.arena.email.EmailAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/email")
public class EmailController {

    private final EmailAuthService emailAuthService;

    public EmailController(EmailAuthService emailAuthService) {
        this.emailAuthService = emailAuthService;
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, String>> verify(@RequestBody Map<String, String> body) {
        emailAuthService.verifyEmail(body.get("token"));
        return ResponseEntity.ok(Map.of("message", "Email verified successfully! You can now sign in."));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerification(@RequestBody Map<String, String> body) {
        emailAuthService.resendVerification(body.get("email"));
        return ResponseEntity.ok(Map.of("message", "If an unverified account exists for that email, a new verification link has been sent."));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody Map<String, String> body) {
        emailAuthService.requestPasswordReset(body.get("email"));
        return ResponseEntity.ok(Map.of("message", "If that email is registered, a password reset link has been sent."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody Map<String, String> body) {
        emailAuthService.resetPassword(body.get("token"), body.get("newPassword"));
        return ResponseEntity.ok(Map.of("message", "Your password has been updated. You can now sign in with your new password."));
    }
}
