package com.handcricket.arena.service;

import com.handcricket.arena.dto.DeliveryDto;
import com.handcricket.arena.dto.MatchResponse;
import com.handcricket.arena.dto.MoveRequest;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.GameException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.game.*;
import com.handcricket.arena.mapper.MatchMapper;
import com.handcricket.arena.repository.*;
import com.handcricket.arena.websocket.WsGameEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class MultiplayerGameManager {

    private static final Logger log = LoggerFactory.getLogger(MultiplayerGameManager.class);

    private final MatchRepository matchRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final GameEngine gameEngine;
    private final MatchMapper matchMapper;
    private final SimpMessagingTemplate messagingTemplate;

    // In-memory room session tracking for real-time moves
    private final Map<String, RoomSession> activeRooms = new ConcurrentHashMap<>();

    public MultiplayerGameManager(
            MatchRepository matchRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            GameEngine gameEngine,
            MatchMapper matchMapper,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.matchRepository = matchRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.gameEngine = gameEngine;
        this.matchMapper = matchMapper;
        this.messagingTemplate = messagingTemplate;
    }

    private static class RoomSession {
        private final String roomCode;
        private final ReentrantLock lock = new ReentrantLock();
        private final Map<Long, Integer> pendingMoves = new ConcurrentHashMap<>();
        private int deliverySequence = 1;

        public RoomSession(String roomCode) {
            this.roomCode = roomCode;
        }
    }

    private RoomSession getOrCreateSession(String roomCode) {
        return activeRooms.computeIfAbsent(roomCode, RoomSession::new);
    }

    @Transactional
    public void submitMultiplayerMove(String roomCode, Long userId, MoveRequest request) {
        Match match = matchRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + roomCode));

        if (match.getStatus() != MatchStatus.IN_PROGRESS) {
            throw new GameException("Match is not in progress. Current status: " + match.getStatus());
        }

        int number = request.number();
        if (number < 1 || number > 10) {
            throw new BadRequestException("Selected number must be between 1 and 10.");
        }

        // Verify player is part of this match
        MatchPlayer player = match.getPlayers().stream()
                .filter(p -> p.getUser() != null && userId.equals(p.getUser().getId()))
                .findFirst()
                .orElseThrow(() -> new GameException("You are not an authorized player in this match."));

        RoomSession session = getOrCreateSession(roomCode);
        session.lock.lock();
        try {
            // Check for duplicate submission
            if (session.pendingMoves.containsKey(userId)) {
                log.info("Player {} already submitted move for ball {} in room {}", userId, session.deliverySequence, roomCode);
                return; // idempotent ignore
            }

            // Store secret move
            session.pendingMoves.put(userId, number);

            // If only 1 player has submitted so far
            if (session.pendingMoves.size() < 2) {
                log.info("Player {} locked move in room {}. Waiting for opponent.", userId, roomCode);
                MatchResponse currentMatchState = matchMapper.toMatchResponse(match, userId, true);
                WsGameEvent event = WsGameEvent.moveLocked(
                        roomCode,
                        player.getPlayerName() + " has locked in their number!",
                        currentMatchState
                );
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                return;
            }

            // BOTH players have submitted! Resolve delivery atomically
            resolveSimultaneousMoves(match, session);

        } finally {
            session.lock.unlock();
        }
    }

    private void resolveSimultaneousMoves(Match match, RoomSession session) {
        Innings currentInnings = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == match.getCurrentInnings())
                .findFirst()
                .orElseThrow(() -> new GameException("Current innings not found."));

        MatchPlayer batter = currentInnings.getBattingPlayer();
        MatchPlayer bowler = currentInnings.getBowlingPlayer();

        Long batterUserId = (batter != null && batter.getUser() != null) ? batter.getUser().getId() : null;
        Long bowlerUserId = (bowler != null && bowler.getUser() != null) ? bowler.getUser().getId() : null;

        Integer batterNumber = session.pendingMoves.get(batterUserId);
        Integer bowlerNumber = session.pendingMoves.get(bowlerUserId);

        if (batterNumber == null || bowlerNumber == null) {
            log.error("Missing moves: batter={}, bowler={}", batterNumber, bowlerNumber);
            return;
        }

        MatchRuleConfig rules = new MatchRuleConfig(
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit()
        );

        InningsState state = new InningsState(
                currentInnings.getInningsNumber(),
                currentInnings.getTotalRuns(),
                currentInnings.getWicketsLost(),
                currentInnings.getBallsFaced(),
                currentInnings.getTargetRuns(),
                currentInnings.getStatus(),
                currentInnings.getCompletionReason()
        );

        int deliveryNumber = currentInnings.getDeliveries().size() + 1;
        DeliveryOutcome outcome = gameEngine.resolveDelivery(deliveryNumber, batterNumber, bowlerNumber, state, rules);

        Delivery delivery = new Delivery(
                currentInnings,
                outcome.deliveryNumber(),
                outcome.batterNumber(),
                outcome.opponentNumber(),
                outcome.runsScored(),
                outcome.isWicket(),
                outcome.commentary()
        );
        currentInnings.addDelivery(delivery);

        currentInnings.setTotalRuns(outcome.totalRuns());
        currentInnings.setWicketsLost(outcome.wicketsLost());
        currentInnings.setBallsFaced(outcome.ballsFaced());

        // Clear moves for next ball
        session.pendingMoves.clear();
        session.deliverySequence++;

        DeliveryDto deliveryDto = matchMapper.toDeliveryDto(delivery);

        if (outcome.inningsCompleted()) {
            currentInnings.setStatus(InningsStatus.COMPLETED);
            currentInnings.setCompletionReason(outcome.inningsCompletionReason());

            if (match.getCurrentInnings() == 1) {
                // First innings completed -> Setup second innings
                int target = gameEngine.calculateTarget(outcome.totalRuns());
                match.setCurrentInnings(2);

                batter.setFinalScore(outcome.totalRuns());
                batter.setWicketsLost(outcome.wicketsLost());
                batter.setBallsFaced(outcome.ballsFaced());

                Innings innings2 = new Innings(match, 2, bowler, batter, target);
                innings2.setStatus(InningsStatus.IN_PROGRESS);
                match.addInnings(innings2);

                Match saved = matchRepository.save(match);
                MatchResponse response = matchMapper.toMatchResponse(saved, null, false);

                WsGameEvent event = WsGameEvent.inningsTransition(
                        match.getRoomCode(),
                        "Innings 1 Over! Target to chase: " + target + " runs.",
                        response
                );
                messagingTemplate.convertAndSend("/topic/match/" + match.getRoomCode(), event);
                return;
            } else {
                // Second innings completed -> Match completed!
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());

                batter.setFinalScore(outcome.totalRuns());
                batter.setWicketsLost(outcome.wicketsLost());
                batter.setBallsFaced(outcome.ballsFaced());

                finalizeMultiplayerResult(match);

                Match saved = matchRepository.save(match);
                MatchResponse response = matchMapper.toMatchResponse(saved, null, false);

                WsGameEvent event = WsGameEvent.matchCompleted(
                        match.getRoomCode(),
                        "Match Complete! " + match.getResultSummary(),
                        response
                );
                messagingTemplate.convertAndSend("/topic/match/" + match.getRoomCode(), event);
                activeRooms.remove(match.getRoomCode());
                return;
            }
        }

        Match saved = matchRepository.save(match);
        MatchResponse response = matchMapper.toMatchResponse(saved, null, false);

        WsGameEvent event = WsGameEvent.deliveryResolved(
                match.getRoomCode(),
                outcome.commentary(),
                deliveryDto,
                response
        );
        messagingTemplate.convertAndSend("/topic/match/" + match.getRoomCode(), event);
    }

    private void finalizeMultiplayerResult(Match match) {
        Innings inn1 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 1).findFirst().orElseThrow();
        Innings inn2 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 2).findFirst().orElseThrow();

        MatchPlayer p1 = inn1.getBattingPlayer();
        MatchPlayer p2 = inn2.getBattingPlayer();

        int score1 = inn1.getTotalRuns();
        int score2 = inn2.getTotalRuns();

        boolean p2Won = score2 > score1;
        boolean tied = score1 == score2;

        if (tied) {
            match.setResultSummary("Match Tied! Both players scored " + score1 + " runs.");
            p1.setResult(MatchResultType.TIED);
            p2.setResult(MatchResultType.TIED);
        } else if (p2Won) {
            int wicketsRemaining = match.getWicketsLimit() != null ? match.getWicketsLimit() - inn2.getWicketsLost() : 10 - inn2.getWicketsLost();
            String summary = p2.getPlayerName() + " won by " + wicketsRemaining + (wicketsRemaining == 1 ? " wicket!" : " wickets!");
            match.setResultSummary(summary);
            p2.setResult(MatchResultType.WON);
            p1.setResult(MatchResultType.LOST);
            if (p2.getUser() != null) {
                match.setWinner(p2.getUser());
            }
        } else {
            int runsDeficit = score1 - score2;
            String summary = p1.getPlayerName() + " won by " + runsDeficit + (runsDeficit == 1 ? " run!" : " runs!");
            match.setResultSummary(summary);
            p1.setResult(MatchResultType.WON);
            p2.setResult(MatchResultType.LOST);
            if (p1.getUser() != null) {
                match.setWinner(p1.getUser());
            }
        }

        updateStats(p1, p1.getResult() == MatchResultType.WON, p1.getResult() == MatchResultType.LOST, tied, p1.getFinalScore());
        updateStats(p2, p2.getResult() == MatchResultType.WON, p2.getResult() == MatchResultType.LOST, tied, p2.getFinalScore());
    }

    private void updateStats(MatchPlayer player, boolean won, boolean lost, boolean tied, int runs) {
        if (player.getUser() != null) {
            PlayerStatistics stats = playerStatisticsRepository.findByUserId(player.getUser().getId())
                    .orElseGet(() -> new PlayerStatistics(player.getUser()));
            stats.recordMatch(won, lost, tied, runs);
            playerStatisticsRepository.save(stats);
        }
    }

    public void broadcastRoomUpdate(String roomCode, String message, MatchResponse matchResponse) {
        WsGameEvent event = WsGameEvent.roomUpdate(roomCode, message, matchResponse);
        messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
    }

    public void broadcastEmojiReaction(String roomCode, String emoji, String sender) {
        WsGameEvent event = WsGameEvent.emojiReaction(roomCode, emoji, sender);
        messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
    }
}
