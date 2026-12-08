package com.handcricket.arena.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.dto.*;
import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchMode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("Full-Stack Match and Auth Integration Tests")
class MatchControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String userJwtToken;
    private Long createdUserId;

    @BeforeEach
    void setUp() throws Exception {
        // Register a test user
        String uniqueSuffix = System.currentTimeMillis() + "_" + (int)(Math.random() * 1000);
        RegisterRequest registerReq = new RegisterRequest(
                "cricketer_" + uniqueSuffix,
                "player_" + uniqueSuffix + "@arena.com",
                "Password123!"
        );

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        AuthResponse authResponse = objectMapper.readValue(result.getResponse().getContentAsString(), AuthResponse.class);
        userJwtToken = authResponse.token();
        createdUserId = authResponse.userId();
    }

    @Test
    @DisplayName("Retrieve supported match formats")
    void testGetFormats() throws Exception {
        mockMvc.perform(get("/api/matches/formats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.oversOptions", hasItems(1, 3, 5, 10, 20, 50)))
                .andExpect(jsonPath("$.wicketsOptions", hasItems(1, 3, 5, 10)))
                .andExpect(jsonPath("$.modes", hasItems("COMPUTER", "MULTIPLAYER")));
    }

    @Test
    @DisplayName("Create computer match, submit deliveries, and inspect scorecard")
    void testComputerMatchPlaythrough() throws Exception {
        CreateMatchRequest createReq = new CreateMatchRequest(
                MatchMode.COMPUTER,
                FormatType.OVERS,
                1, // 1 over match
                3, // 3 wickets
                true,
                "RANDOM"
        );

        // 1. Create match
        MvcResult createResult = mockMvc.perform(post("/api/matches")
                        .header("Authorization", "Bearer " + userJwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andReturn();

        MatchResponse matchResponse = objectMapper.readValue(createResult.getResponse().getContentAsString(), MatchResponse.class);
        Long matchId = matchResponse.id();

        // 2. Submit a move (number 6)
        MoveRequest moveReq = new MoveRequest(6, 1);
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + userJwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(moveReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryNumber").value(1))
                .andExpect(jsonPath("$.matchState").exists());

        // 3. Inspect scorecard
        mockMvc.perform(get("/api/matches/" + matchId + "/scorecard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchId").value(matchId))
                .andExpect(jsonPath("$.innings", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    @DisplayName("Create multiplayer room and join with second player")
    void testMultiplayerRoomCreationAndJoin() throws Exception {
        // Register second player
        String uniqueSuffix = "p2_" + System.currentTimeMillis();
        RegisterRequest registerP2 = new RegisterRequest(
                "p2_" + uniqueSuffix,
                "p2_" + uniqueSuffix + "@arena.com",
                "Password123!"
        );

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerP2)))
                .andExpect(status().isCreated())
                .andReturn();

        AuthResponse p2Auth = objectMapper.readValue(regResult.getResponse().getContentAsString(), AuthResponse.class);

        // Host creates room
        CreateMatchRequest createReq = new CreateMatchRequest(
                MatchMode.MULTIPLAYER,
                FormatType.OVERS,
                3,
                5,
                true,
                null
        );

        MvcResult roomResult = mockMvc.perform(post("/api/matches")
                        .header("Authorization", "Bearer " + userJwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITING_FOR_PLAYERS"))
                .andExpect(jsonPath("$.roomCode").isNotEmpty())
                .andReturn();

        MatchResponse room = objectMapper.readValue(roomResult.getResponse().getContentAsString(), MatchResponse.class);

        // Second player joins room
        JoinMatchRequest joinReq = new JoinMatchRequest(room.roomCode());
        mockMvc.perform(post("/api/matches/join")
                        .header("Authorization", "Bearer " + p2Auth.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(joinReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.players", hasSize(2)));
    }

    @Test
    @DisplayName("Leaderboard is publicly accessible")
    void testLeaderboardPublicAccess() throws Exception {
        mockMvc.perform(get("/api/leaderboard"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Unauthorized requests without JWT are rejected on protected endpoints")
    void testUnauthorizedRejection() throws Exception {
        mockMvc.perform(get("/api/players/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/matches/history"))
                .andExpect(status().isUnauthorized());
    }
}
