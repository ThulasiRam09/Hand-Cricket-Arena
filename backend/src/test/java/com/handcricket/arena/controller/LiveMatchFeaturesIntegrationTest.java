package com.handcricket.arena.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.dto.AuthResponse;
import com.handcricket.arena.dto.MatchResponse;
import com.handcricket.arena.dto.RegisterRequest;
import com.handcricket.arena.entity.Match;
import com.handcricket.arena.entity.MatchPlayer;
import com.handcricket.arena.repository.MatchPlayerRepository;
import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.repository.MilestoneEventRepository;
import com.handcricket.arena.service.MatchService;
import com.handcricket.arena.service.MultiplayerGameManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import org.springframework.transaction.annotation.Transactional;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "app.auth.require-email-verification=false",
        "app.email.provider=none"
})
@AutoConfigureMockMvc
@DisplayName("Live Match Intelligence, Toss, Idempotency, Milestones & Rematch Tests")
class LiveMatchFeaturesIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private MatchService matchService;
    @Autowired private MultiplayerGameManager multiplayerGameManager;
    @Autowired private MatchRepository matchRepository;
    @Autowired private MatchPlayerRepository matchPlayerRepository;
    @Autowired private MilestoneEventRepository milestoneEventRepository;

    private AuthResponse registerPlayer(String prefix) throws Exception {
        String uniq = prefix + "_" + System.nanoTime();
        RegisterRequest req = new RegisterRequest(uniq, uniq + "@arena.test", "StrongPass1", prefix);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readValue(res.getResponse().getContentAsString(), AuthResponse.class);
    }

    @Test
    @DisplayName("Friends room toss -> winner chooses BAT/BOWL -> secret simultaneous moves -> rematch creates READY room")
    void testTossSecretMovesAndRematchFlow() throws Exception {
        AuthResponse p1 = registerPlayer("host");
        AuthResponse p2 = registerPlayer("chal");

        // Create 1-over, 1-wicket multiplayer room
        MvcResult createRes = mockMvc.perform(post("/api/rooms")
                        .header("Authorization", "Bearer " + p1.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "matchMode", "MULTIPLAYER",
                                "formatType", "OVERS",
                                "oversLimit", 1,
                                "wicketsLimit", 1,
                                "inningsCount", 1
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        MatchResponse created = objectMapper.readValue(createRes.getResponse().getContentAsString(), MatchResponse.class);
        String roomCode = created.roomCode();

        // Challenger joins
        mockMvc.perform(post("/api/rooms/join")
                        .header("Authorization", "Bearer " + p2.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("roomCode", roomCode))))
                .andExpect(status().isOk());

        // Perform fair randomized toss
        MvcResult tossRes = mockMvc.perform(post("/api/rooms/" + roomCode + "/toss")
                        .header("Authorization", "Bearer " + p1.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tossWinnerPlayerId").isNumber())
                .andReturn();
        MatchResponse afterToss = objectMapper.readValue(tossRes.getResponse().getContentAsString(), MatchResponse.class);
        Long winnerId = afterToss.tossWinnerPlayerId();
        boolean p1Won = afterToss.players().get(0).id().equals(winnerId);
        String winnerToken = p1Won ? p1.token() : p2.token();
        String loserToken = p1Won ? p2.token() : p1.token();

        // Loser cannot submit toss decision
        mockMvc.perform(post("/api/rooms/" + roomCode + "/toss/decision")
                        .header("Authorization", "Bearer " + loserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "BAT"))))
                .andExpect(status().isBadRequest());

        // Winner chooses BAT -> match starts IN_PROGRESS
        MvcResult startRes = mockMvc.perform(post("/api/rooms/" + roomCode + "/toss/decision")
                        .header("Authorization", "Bearer " + winnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "BAT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andReturn();
        MatchResponse started = objectMapper.readValue(startRes.getResponse().getContentAsString(), MatchResponse.class);
        Long matchId = started.id();

        // First player submits secret number 7 -> NOT resolved yet, hidden from deliveries
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + winnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("number", 7, "clientDeliveryIndex", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRuns").value(0))
                .andExpect(jsonPath("$.matchState.innings[0].deliveries.length()").value(0))
                .andExpect(jsonPath("$.matchState.myMoveLocked").value(true))
                .andExpect(jsonPath("$.matchState.opponentMoveLocked").value(false));

        // GET /api/matches/{id} tells Player 2 myMoveLocked=false & opponentMoveLocked=true (while keeping 7 secret!)
        mockMvc.perform(get("/api/matches/" + matchId)
                        .header("Authorization", "Bearer " + loserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.myMoveLocked").value(false))
                .andExpect(jsonPath("$.opponentMoveLocked").value(true))
                .andExpect(jsonPath("$.innings[0].deliveries.length()").value(0));

        // GET /api/matches/{id} tells Player 1 myMoveLocked=true & opponentMoveLocked=false
        mockMvc.perform(get("/api/matches/" + matchId)
                        .header("Authorization", "Bearer " + winnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.myMoveLocked").value(true))
                .andExpect(jsonPath("$.opponentMoveLocked").value(false));

        // Duplicate submission from same player is ignored safely
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + winnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("number", 9, "clientDeliveryIndex", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchState.innings[0].deliveries.length()").value(0));

        // Second player submits matching 7 -> WICKET! Single-innings 1-wicket match finishes!
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + loserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("number", 7, "clientDeliveryIndex", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchState.status").value("COMPLETED"));

        // Rematch request -> offer -> accept creates new READY room with both players
        mockMvc.perform(post("/api/matches/" + matchId + "/rematch/request")
                        .header("Authorization", "Bearer " + p1.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OFFERED"));

        MvcResult acceptRes = mockMvc.perform(post("/api/matches/" + matchId + "/rematch/respond")
                        .header("Authorization", "Bearer " + p2.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accept", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"))
                .andExpect(jsonPath("$.newRoomCode").isNotEmpty())
                .andReturn();
        assertTrue(acceptRes.getResponse().getContentAsString().contains("HCA-"));
    }

    @Test
    @Transactional
    @DisplayName("AI match idempotency and single-trigger milestone persistence")
    void testAiIdempotencyAndMilestoneOnce() throws Exception {
        AuthResponse user = registerPlayer("ms");

        MvcResult createRes = mockMvc.perform(post("/api/matches")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "matchMode", "COMPUTER",
                                "formatType", "OVERS",
                                "oversLimit", 5,
                                "wicketsLimit", 10,
                                "userBatsFirst", true,
                                "aiDifficulty", "BEGINNER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        MatchResponse created = objectMapper.readValue(createRes.getResponse().getContentAsString(), MatchResponse.class);
        Long matchId = created.id();

        // First move at index 1 succeeds
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("number", 4, "clientDeliveryIndex", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchState.innings[0].deliveries.length()").value(1));

        // Duplicate stale deliveryIndex 1 is ignored safely (still 1 delivery)
        mockMvc.perform(post("/api/matches/" + matchId + "/move")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("number", 6, "clientDeliveryIndex", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchState.innings[0].deliveries.length()").value(1));

        // Milestone recording is idempotent (crossing 50 twice never creates duplicate rows)
        Match entity = matchRepository.findById(matchId).orElseThrow();
        MatchPlayer human = matchPlayerRepository.findById(created.players().get(0).id()).orElseThrow();
        assertNotNull(matchService.recordCrossedMilestones(entity, 1, human, 46, 54, 10));
        assertNull(matchService.recordCrossedMilestones(entity, 1, human, 46, 54, 10));
        assertEquals(1, milestoneEventRepository.findByMatchIdOrderByCreatedAtAsc(matchId).size());
    }

    @Test
    @DisplayName("Lobby-to-LiveMatch overlapping WebSocket disconnect never terminates an active friend match")
    void testOverlappingWebSocketSessionNeverTerminatesMatch() throws Exception {
        AuthResponse p1 = registerPlayer("ws1");
        AuthResponse p2 = registerPlayer("ws2");

        MvcResult createRes = mockMvc.perform(post("/api/rooms")
                        .header("Authorization", "Bearer " + p1.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "matchMode", "MULTIPLAYER",
                                "formatType", "OVERS",
                                "oversLimit", 2,
                                "wicketsLimit", 5,
                                "inningsCount", 2
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        MatchResponse created = objectMapper.readValue(createRes.getResponse().getContentAsString(), MatchResponse.class);
        String roomCode = created.roomCode();

        mockMvc.perform(post("/api/rooms/join")
                        .header("Authorization", "Bearer " + p2.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("roomCode", roomCode))))
                .andExpect(status().isOk());

        MvcResult startRes = mockMvc.perform(post("/api/rooms/" + roomCode + "/start")
                        .header("Authorization", "Bearer " + p1.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andReturn();
        MatchResponse started = objectMapper.readValue(startRes.getResponse().getContentAsString(), MatchResponse.class);
        Long p1PlayerId = started.players().get(0).id();

        // Simulate WaitingRoom WS ("lobby-ws") still open when LiveMatch WS ("match-ws") subscribes, then "lobby-ws" closes
        multiplayerGameManager.handlePlayerConnected(roomCode, p1PlayerId, "lobby-ws");
        multiplayerGameManager.handlePlayerConnected(roomCode, p1PlayerId, "match-ws");
        multiplayerGameManager.handlePlayerDisconnected(roomCode, p1PlayerId, "lobby-ws");

        // Match remains IN_PROGRESS and players can continue playing normally
        mockMvc.perform(get("/api/matches/" + started.id())
                        .header("Authorization", "Bearer " + p1.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }
}
