package com.handcricket.arena.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.dto.*;
import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "app.auth.require-email-verification=false")
@AutoConfigureMockMvc
@DisplayName("Social, AI Insights, Rooms, Chat, Achievements & Voice Integration Tests")
class SocialAndFeaturesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private AuthResponse registerUser(String prefix) throws Exception {
        String suffix = prefix + "_" + System.nanoTime();
        RegisterRequest req = new RegisterRequest(suffix, suffix + "@arena.test", "Secret123!", "Full " + prefix);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readValue(res.getResponse().getContentAsString(), AuthResponse.class);
    }

    @Test
    @DisplayName("Auth refresh, logout, and user profile update")
    void testAuthAndUserProfile() throws Exception {
        AuthResponse user = registerUser("prof");

        mockMvc.perform(post("/api/auth/refresh")
                        .header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Striker Pro",
                                "preferredTheme", "LIGHT",
                                "avatarUrl", "⚡"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Striker Pro"))
                .andExpect(jsonPath("$.preferredTheme").value("LIGHT"));

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Friend search, request, accept, invite, room chat auth & voice ICE servers")
    void testFriendsRoomsChatAndVoice() throws Exception {
        AuthResponse alice = registerUser("alice");
        AuthResponse bob = registerUser("bob");
        AuthResponse mallory = registerUser("mallory");

        // Search bob
        mockMvc.perform(get("/api/users/search?username=" + bob.username())
                        .header("Authorization", "Bearer " + alice.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].username").value(bob.username()));

        // Alice sends friend request to Bob
        MvcResult reqRes = mockMvc.perform(post("/api/friends/requests")
                        .header("Authorization", "Bearer " + alice.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("receiverId", bob.userId()))))
                .andExpect(status().isCreated())
                .andReturn();
        Long requestId = ((Number) objectMapper.readValue(reqRes.getResponse().getContentAsString(), Map.class).get("id")).longValue();

        // Bob accepts
        mockMvc.perform(post("/api/friends/requests/" + requestId + "/accept")
                        .header("Authorization", "Bearer " + bob.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        // Alice sees Bob in friends list
        mockMvc.perform(get("/api/friends")
                        .header("Authorization", "Bearer " + alice.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].username").value(bob.username()));

        // Alice creates room with HCA- prefix
        CreateMatchRequest roomReq = new CreateMatchRequest(
                MatchMode.MULTIPLAYER, FormatType.OVERS, 1, 1, true, null, null, null, 2, null, true
        );
        MvcResult roomRes = mockMvc.perform(post("/api/rooms")
                        .header("Authorization", "Bearer " + alice.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(roomReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.roomCode", startsWith("HCA-")))
                .andReturn();
        MatchResponse room = objectMapper.readValue(roomRes.getResponse().getContentAsString(), MatchResponse.class);

        // Alice invites Bob
        mockMvc.perform(post("/api/rooms/" + room.roomCode() + "/invite")
                        .header("Authorization", "Bearer " + alice.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("friendId", bob.userId()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.roomCode").value(room.roomCode()));

        // Bob joins and marks ready
        mockMvc.perform(post("/api/rooms/join")
                        .header("Authorization", "Bearer " + bob.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new JoinMatchRequest(room.roomCode()))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rooms/" + room.roomCode() + "/ready")
                        .header("Authorization", "Bearer " + bob.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("ready", true))))
                .andExpect(status().isOk());

        // Authorized participant can read chat; non-participant (Mallory) is rejected!
        mockMvc.perform(get("/api/rooms/" + room.roomCode() + "/chat")
                        .header("Authorization", "Bearer " + bob.token()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/rooms/" + room.roomCode() + "/chat")
                        .header("Authorization", "Bearer " + mallory.token()))
                .andExpect(status().isUnauthorized());

        // Voice ICE servers endpoint
        mockMvc.perform(get("/api/voice/ice-servers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.iceServers", hasSize(greaterThanOrEqualTo(1))));

        // Remove friend
        mockMvc.perform(delete("/api/friends/" + bob.userId())
                        .header("Authorization", "Bearer " + alice.token()))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Adaptive AI match updates profile, insights, statistics, achievements, and filtered history")
    void testAIMatchLearningAndStats() throws Exception {
        AuthResponse player = registerUser("aiplayer");

        mockMvc.perform(get("/api/ai/difficulty"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        // Single-innings 1-wicket Expert AI match finishes quickly and unlocks FIRST_MATCH
        CreateMatchRequest req = new CreateMatchRequest(
                MatchMode.COMPUTER, FormatType.OVERS, 1, 1, true, "EXPERT", null, null, 1, "EXPERT", false
        );
        MvcResult createRes = mockMvc.perform(post("/api/matches")
                        .header("Authorization", "Bearer " + player.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        Long matchId = objectMapper.readValue(createRes.getResponse().getContentAsString(), MatchResponse.class).id();

        for (int ball = 1; ball <= 6; ball++) {
            MvcResult mr = mockMvc.perform(post("/api/matches/" + matchId + "/move")
                            .header("Authorization", "Bearer " + player.token())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new MoveRequest(5, ball))))
                    .andExpect(status().isOk())
                    .andReturn();
            MoveResponse move = objectMapper.readValue(mr.getResponse().getContentAsString(), MoveResponse.class);
            if (move.matchCompleted()) break;
        }

        // Verify AI profile learned player's deliveries
        mockMvc.perform(get("/api/ai/insights")
                        .header("Authorization", "Bearer " + player.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalObservations", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.difficultyBreakdown", hasSize(5)))
                .andExpect(jsonPath("$.numberMatrix", hasSize(10)));

        // Verify statistics & phase breakdown
        mockMvc.perform(get("/api/statistics/me")
                        .header("Authorization", "Bearer " + player.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchesPlayed", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.phaseBreakdown", hasSize(3)));

        // Verify achievements seeded & FIRST_MATCH unlocked
        mockMvc.perform(get("/api/achievements")
                        .header("Authorization", "Bearer " + player.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(9)))
                .andExpect(jsonPath("$[?(@.code=='FIRST_MATCH')].unlocked", hasItem(true)));

        // Filtered history & categorized leaderboard
        mockMvc.perform(get("/api/matches/history?mode=COMPUTER&format=OVERS")
                        .header("Authorization", "Bearer " + player.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(get("/api/leaderboard?category=RUNS"))
                .andExpect(status().isOk());
    }
}
