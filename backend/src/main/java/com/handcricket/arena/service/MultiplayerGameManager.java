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
        return activeRooms.computeIfAbsent(MatchService.normalizeRoomCode(roomCode), RoomSession::new);
    }

    @Transactional
    public MatchResponse submitMultiplayerMove(String roomCode, Long userId, MoveRequest request) {
        return submitMultiplayerMove(roomCode, userId, request.guestToken(), request);
    }

    @Transactional
    public MatchResponse submitMultiplayerMove(String roomCode, Long userId, String guestToken, MoveRequest request) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        String effectiveGuestToken = (userId == null && guestToken != null && !guestToken.isBlank())
                ? guestToken.trim()
                : (userId == null && request.guestToken() != null && !request.guestToken().isBlank() ? request.guestToken().trim() : null);

        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + normalizedCode));

        if (match.getStatus() != MatchStatus.IN_PROGRESS) {
            throw new GameException("Match is not in progress. Current status: " + match.getStatus());
        }

        int number = request.number();
        if (number < 1 || number > 10) {
            throw new BadRequestException("Selected number must be between 1 and 10.");
        }

        // Verify player is part of this match (supports registered users AND guests)
        MatchPlayer player = resolvePlayer(match, userId, effectiveGuestToken);
        if (player == null) {
            throw new GameException("You are not an authorized player in this match.");
        }

        Long playerKey = player.getId();
        RoomSession session = getOrCreateSession(normalizedCode);
        session.lock.lock();
        try {
            // Check for duplicate submission for this delivery
            if (session.pendingMoves.containsKey(playerKey)) {
                log.info("Player {} (matchPlayerId={}) already submitted move for ball {} in room {}",
                        player.getPlayerName(), playerKey, session.deliverySequence, normalizedCode);
                return matchMapper.toMatchResponse(match, userId, effectiveGuestToken, false);
            }

            // Store secret move keyed by MatchPlayer ID (never null, works for guests + registered)
            session.pendingMoves.put(playerKey, number);

            // If only 1 player has submitted so far
            if (session.pendingMoves.size() < 2) {
                log.info("Player {} (matchPlayerId={}) locked move in room {}. Waiting for opponent.",
                        player.getPlayerName(), playerKey, normalizedCode);
                MatchResponse currentMatchState = matchMapper.toMatchResponse(match, null, null, true);
                WsGameEvent event = WsGameEvent.moveLocked(
                        normalizedCode,
                        player.getPlayerName() + " has locked in their number!",
                        currentMatchState,
                        playerKey
                );
                messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
                return matchMapper.toMatchResponse(match, userId, effectiveGuestToken, false);
            }

            // BOTH players have submitted! Resolve delivery atomically
            return resolveSimultaneousMoves(match, session, userId, effectiveGuestToken);

        } finally {
            session.lock.unlock();
        }
    }

    public MatchPlayer resolvePlayer(Match match, Long userId, String guestToken) {
        if (userId != null) {
            return match.getPlayers().stream()
                    .filter(p -> p.getUser() != null && userId.equals(p.getUser().getId()))
                    .findFirst()
                    .orElse(null);
        }
        if (guestToken != null && !guestToken.isBlank()) {
            return match.getPlayers().stream()
                    .filter(p -> guestToken.trim().equals(p.getGuestToken()))
                    .findFirst()
                    .orElse(null);
        }
        return null;
    }

    public boolean isMoveLockedByPlayer(String roomCode, Long matchPlayerId) {
        if (roomCode == null || matchPlayerId == null) return false;
        RoomSession session = activeRooms.get(MatchService.normalizeRoomCode(roomCode));
        return session != null && session.pendingMoves.containsKey(matchPlayerId);
    }

    public Long getLockedActorPlayerId(String roomCode) {
        if (roomCode == null) return null;
        RoomSession session = activeRooms.get(MatchService.normalizeRoomCode(roomCode));
        if (session == null || session.pendingMoves.isEmpty()) return null;
        return session.pendingMoves.keySet().iterator().next();
    }

    private MatchResponse resolveSimultaneousMoves(Match match, RoomSession session, Long callerUserId, String callerGuestToken) {
        String roomCode = MatchService.normalizeRoomCode(match.getRoomCode());
        Innings currentInnings = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == match.getCurrentInnings())
                .findFirst()
                .orElseThrow(() -> new GameException("Current innings not found."));

        MatchPlayer batter = currentInnings.getBattingPlayer();
        MatchPlayer bowler = currentInnings.getBowlingPlayer();

        Long batterKey = batter != null ? batter.getId() : null;
        Long bowlerKey = bowler != null ? bowler.getId() : null;

        Integer batterNumber = batterKey != null ? session.pendingMoves.get(batterKey) : null;
        Integer bowlerNumber = bowlerKey != null ? session.pendingMoves.get(bowlerKey) : null;

        if (batterNumber == null || bowlerNumber == null) {
            log.error("Missing moves in room {}: batterKey={} ({}), bowlerKey={} ({})",
                    roomCode, batterKey, batterNumber, bowlerKey, bowlerNumber);
            session.pendingMoves.clear();
            WsGameEvent err = WsGameEvent.error(roomCode, "Sync issue occurred — please pick your number again.");
            messagingTemplate.convertAndSend("/topic/match/" + roomCode, err);
            return matchMapper.toMatchResponse(match, callerUserId, callerGuestToken, false);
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

                Match saved = matchRepository.saveAndFlush(match);
                MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false);

                WsGameEvent event = WsGameEvent.inningsTransition(
                        roomCode,
                        "Innings 1 Over! Target to chase: " + target + " runs.",
                        broadcastResponse
                );
                event = new WsGameEvent(event.type(), event.roomCode(), event.message(), deliveryDto,
                        event.matchState(), null, null, null, event.timestamp());
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false);
            } else {
                // Second innings completed -> Match completed!
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());

                batter.setFinalScore(outcome.totalRuns());
                batter.setWicketsLost(outcome.wicketsLost());
                batter.setBallsFaced(outcome.ballsFaced());

                finalizeMultiplayerResult(match);

                Match saved = matchRepository.saveAndFlush(match);
                MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false);

                WsGameEvent event = WsGameEvent.matchCompleted(
                        roomCode,
                        "Match Complete! " + match.getResultSummary(),
                        broadcastResponse
                );
                event = new WsGameEvent(event.type(), event.roomCode(), event.message(), deliveryDto,
                        event.matchState(), null, null, null, event.timestamp());
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                activeRooms.remove(roomCode);
                return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false);
            }
        }

        Match saved = matchRepository.saveAndFlush(match);
        MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false);

        WsGameEvent event = WsGameEvent.deliveryResolved(
                roomCode,
                outcome.commentary(),
                deliveryDto,
                broadcastResponse
        );
        messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
        return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false);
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

        updateStats(p1, p1.getResult() == MatchResultType.WON, p1.getResult() == MatchResultType.LOST, tied,
                p1.getFinalScore(), p1.getWicketsLost(), p1.getBallsFaced());
        updateStats(p2, p2.getResult() == MatchResultType.WON, p2.getResult() == MatchResultType.LOST, tied,
                p2.getFinalScore(), p2.getWicketsLost(), p2.getBallsFaced());
    }

    private void updateStats(MatchPlayer player, boolean won, boolean lost, boolean tied, int runs, int wicketsLost, int ballsFaced) {
        if (player.getUser() != null) {
            PlayerStatistics stats = playerStatisticsRepository.findByUserId(player.getUser().getId())
                    .orElseGet(() -> new PlayerStatistics(player.getUser()));
            stats.recordMatch(won, lost, tied, runs, wicketsLost, ballsFaced);
            playerStatisticsRepository.save(stats);
        }
    }

    public void broadcastRoomUpdate(String roomCode, String message, MatchResponse matchResponse) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        WsGameEvent event = WsGameEvent.roomUpdate(normalizedCode, message, matchResponse);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastMatchCompleted(String roomCode, String message, MatchResponse matchResponse) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        activeRooms.remove(normalizedCode);
        WsGameEvent event = WsGameEvent.matchCompleted(normalizedCode, message, matchResponse);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastError(String roomCode, String message, Long actorPlayerId) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        WsGameEvent event = WsGameEvent.error(normalizedCode, message, actorPlayerId);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastEmojiReaction(String roomCode, String emoji, String sender) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        WsGameEvent event = WsGameEvent.emojiReaction(normalizedCode, emoji, sender);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }
}
