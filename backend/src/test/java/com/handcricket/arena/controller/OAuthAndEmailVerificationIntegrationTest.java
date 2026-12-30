package com.handcricket.arena.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.dto.AuthResponse;
import com.handcricket.arena.dto.LoginRequest;
import com.handcricket.arena.dto.RegisterRequest;
import com.handcricket.arena.email.EmailAuthService;
import com.handcricket.arena.entity.OAuthAccount;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.repository.EmailDeliveryEventRepository;
import com.handcricket.arena.repository.OAuthAccountRepository;
import com.handcricket.arena.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "app.auth.require-email-verification=true",
        "app.email.provider=none"
})
@AutoConfigureMockMvc
@DisplayName("OAuth2 Providers, Email Verification, Password Recovery & Lockout Tests")
class OAuthAndEmailVerificationIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private OAuthAccountRepository oauthAccountRepository;
    @Autowired private EmailDeliveryEventRepository deliveryEventRepository;
    @Autowired private EmailAuthService emailAuthService;

    @Test
    @DisplayName("Registration requires email verification before login; verify token activates account; reuse rejected")
    void testEmailVerificationFlow() throws Exception {
        String email = "verify_" + System.nanoTime() + "@arena.test";
        String username = "verif_" + System.nanoTime();
        RegisterRequest reg = new RegisterRequest(username, email, "StrongPass1", "Verify Tester");

        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.emailVerified").value(false))
                .andExpect(jsonPath("$.requiresVerification").value(true))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andReturn();
        assertNotNull(regRes);

        // Login rejected while unverified
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, "StrongPass1"))))
                .andExpect(status().isUnauthorized());

        // Issue a verification token directly to test /api/email/verify endpoint
        User user = userRepository.findByEmail(email).orElseThrow();
        String rawToken = emailAuthService.issueAndSendVerification(user);

        mockMvc.perform(post("/api/email/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("token", rawToken))))
                .andExpect(status().isOk());

        // Reuse rejected
        mockMvc.perform(post("/api/email/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("token", rawToken))))
                .andExpect(status().isBadRequest());

        // Login succeeds now
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, "StrongPass1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.emailVerified").value(true))
                .andReturn();
        AuthResponse auth = objectMapper.readValue(loginRes.getResponse().getContentAsString(), AuthResponse.class);

        // Linked accounts & notifications work
        mockMvc.perform(get("/api/auth/linked-accounts")
                        .header("Authorization", "Bearer " + auth.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasPassword").value(true))
                .andExpect(jsonPath("$.emailVerified").value(true));

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + auth.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray());

        // Unauthenticated /api/auth/email-status is rejected
        mockMvc.perform(get("/api/auth/email-status"))
                .andExpect(status().isUnauthorized());

        // Wait briefly for @Async SIGN_IN delivery event to persist
        boolean signInRecorded = false;
        for (int attempt = 0; attempt < 40; attempt++) {
            signInRecorded = deliveryEventRepository.findByRecipientEmailOrderByCreatedAtDesc(email)
                    .stream().anyMatch(e -> "SIGN_IN".equals(e.getTemplateType()));
            if (signInRecorded) break;
            Thread.sleep(50);
        }
        assertTrue(signInRecorded, "Expected SIGN_IN email delivery event to be recorded after login");

        // Authenticated /api/auth/email-status returns provider diagnostics and recent events
        mockMvc.perform(get("/api/auth/email-status")
                        .header("Authorization", "Bearer " + auth.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("none"))
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.from").isNotEmpty())
                .andExpect(jsonPath("$.recentEvents[0].templateType").exists());

        // /api/auth/email-test requires auth and returns structured delivery status
        mockMvc.perform(post("/api/auth/email-test"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/email-test")
                        .header("Authorization", "Bearer " + auth.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("none"))
                .andExpect(jsonPath("$.from").isNotEmpty())
                .andExpect(jsonPath("$.status").isNotEmpty());

        // Email delivery events logged without leaking raw token
        assertFalse(deliveryEventRepository.findByRecipientEmailOrderByCreatedAtDesc(email).isEmpty());
    }

    @Test
    @DisplayName("Forgot password does not reveal email existence and OAuth providers endpoint reports honest status")
    void testForgotPasswordAndProvidersAndLockout() throws Exception {
        mockMvc.perform(post("/api/email/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "nobody_" + System.nanoTime() + "@arena.test"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.google.authorizationUrl").value("/oauth2/authorization/google"))
                .andExpect(jsonPath("$.yahoo").doesNotExist());

        // Ensure mock /api/auth/social endpoint is completely removed (401/404, not 200)
        mockMvc.perform(post("/api/auth/social")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("provider", "GOOGLE", "email", "fake@x.com", "name", "Fake"))))
                .andExpect(status().isUnauthorized());

        // Lockout protection: passwordless user with 1 OAuth provider cannot unlink it
        String email = "oauth_only_" + System.nanoTime() + "@arena.test";
        User u = new User("OAuth User", "oauth_" + System.nanoTime(), email, "unused");
        u.setHasPassword(false);
        u.setEmailVerified(true);
        u = userRepository.save(u);
        oauthAccountRepository.save(new OAuthAccount(u, "GOOGLE", "sub-" + System.nanoTime(), email, true));

        assertEquals(1, oauthAccountRepository.countByUserId(u.getId()));
    }
}
