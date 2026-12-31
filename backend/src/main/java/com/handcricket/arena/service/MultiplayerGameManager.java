package com.handcricket.arena.service;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.GameException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.game.*;
import com.handcricket.arena.mapper.MatchMapper;
import com.handcricket.arena.repository.*;
import com.handcricket.arena.websocket.WsGameEvent;
import com.handcricket.arena.websocket.WsMessageType;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class MultiplayerGameManager {

    private static final Logger log = LoggerFactory.getLogger(MultiplayerGameManager.class);
    private static final int DISCONNECT_GRACE_SECONDS = 180;
    private static final long HTTP_ACTIVITY_SHIELD_SECONDS = 45;
    private static final long EMOJI_COOLDOWN_MS = 1500;

    private final MatchRepository matchRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final GameEngine gameEngine;
    private final MatchEventEngine matchEventEngine;
    private final MatchMapper matchMapper;
    private final SimpMessagingTemplate messagingTemplate;
    private final AchievementService achievementService;
    private final ChatMessageRepository chatMessageRepository;
    private final MatchService matchService;

    private final Map<String, RoomSession> activeRooms = new ConcurrentHashMap<>();
    private final ScheduledExecutorService disconnectScheduler = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "hca-disconnect-grace");
        t.setDaemon(true);
        return t;
    });

    public MultiplayerGameManager(
            MatchRepository matchRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            GameEngine gameEngine,
            MatchEventEngine matchEventEngine,
            MatchMapper matchMapper,
            SimpMessagingTemplate messagingTemplate,
            AchievementService achievementService,
            ChatMessageRepository chatMessageRepository,
            MatchService matchService
    ) {
        this.matchRepository = matchRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.gameEngine = gameEngine;
        this.matchEventEngine = matchEventEngine;
        this.matchMapper = matchMapper;
        this.messagingTemplate = messagingTemplate;
        this.achievementService = achievementService;
        this.chatMessageRepository = chatMessageRepository;
        this.matchService = matchService;
    }

    @PreDestroy
    public void shutdown() {
        disconnectScheduler.shutdownNow();
    }

    private static class RoomSession {
        private final ReentrantLock lock = new ReentrantLock();
        private final Map<Long, Integer> pendingMoves = new ConcurrentHashMap<>();
        private final AtomicLong eventSequence = new AtomicLong(0);
        private final Map<String, Instant> lastEmojiAt = new ConcurrentHashMap<>();
        private final Map<Long, Set<String>> activePlayerSessions = new ConcurrentHashMap<>();
        private final Map<Long, Instant> lastActivityAt = new ConcurrentHashMap<>();
        private final Set<Long> disconnectedPlayerIds = ConcurrentHashMap.newKeySet();
        private final Map<Long, ScheduledFuture<?>> disconnectTimers = new ConcurrentHashMap<>();
        private volatile Long rematchRequesterPlayerId = null;
    }

    private RoomSession getOrCreateSession(String roomCode) {
        return activeRooms.computeIfAbsent(MatchService.normalizeRoomCode(roomCode), k -> new RoomSession());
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

        MatchPlayer player = resolvePlayer(match, userId, effectiveGuestToken);
        if (player == null) {
            throw new GameException("You are not an authorized player in this match.");
        }

        Long playerKey = player.getId();
        recordPlayerActivity(normalizedCode, playerKey);
        RoomSession session = getOrCreateSession(normalizedCode);
        session.lock.lock();
        try {
            Innings currentInnings = match.getInnings().stream()
                    .filter(i -> i.getInningsNumber() == match.getCurrentInnings())
                    .findFirst()
                    .orElseThrow(() -> new GameException("Current innings not found."));

            int expectedDelivery = currentInnings.getDeliveries().size() + 1;
            if (request.clientDeliveryIndex() != null && request.clientDeliveryIndex() != expectedDelivery) {
                log.info("Ignoring stale/duplicate delivery index {} (expected {}) in room {}",
                        request.clientDeliveryIndex(), expectedDelivery, normalizedCode);
                return matchMapper.toMatchResponse(match, userId, effectiveGuestToken, false);
            }

            if (session.pendingMoves.containsKey(playerKey)) {
                log.info("Player {} (matchPlayerId={}) already locked move for ball {} in room {}",
                        player.getPlayerName(), playerKey, expectedDelivery, normalizedCode);
                return matchMapper.toMatchResponse(match, userId, effectiveGuestToken, true, false, null, null);
            }

            // Record secret move privately — never exposed until both players submit
            session.pendingMoves.put(playerKey, number);

            if (session.pendingMoves.size() < 2) {
                long seq = session.eventSequence.incrementAndGet();
                boolean isBatter = currentInnings.getBattingPlayer() != null && playerKey.equals(currentInnings.getBattingPlayer().getId());
                String roleWord = isBatter ? "batting" : "bowling";
                MatchResponse currentMatchState = matchMapper.toMatchResponse(match, null, null, false, true, null, null);
                WsGameEvent event = WsGameEvent.moveLocked(
                        normalizedCode,
                        player.getPlayerName() + " has locked their " + roleWord + " number!",
                        currentMatchState,
                        playerKey
                ).withSequenceAndDetails(seq, null, null, null);
                messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
                return matchMapper.toMatchResponse(match, userId, effectiveGuestToken, true, false, null, null);
            }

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

    public boolean isOpponentMoveLocked(String roomCode, Long myPlayerId) {
        if (roomCode == null) return false;
        RoomSession session = activeRooms.get(MatchService.normalizeRoomCode(roomCode));
        if (session == null || session.pendingMoves.isEmpty()) return false;
        if (myPlayerId == null) return true;
        return session.pendingMoves.keySet().stream().anyMatch(id -> !myPlayerId.equals(id));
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
            session.pendingMoves.clear();
            messagingTemplate.convertAndSend("/topic/match/" + roomCode,
                    WsGameEvent.error(roomCode, "Sync issue occurred — please pick your number again."));
            return matchMapper.toMatchResponse(match, callerUserId, callerGuestToken, false);
        }

        MatchRuleConfig rules = new MatchRuleConfig(
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getInningsCount()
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

        int runsBefore = currentInnings.getTotalRuns();
        int deliveryNumber = currentInnings.getDeliveries().size() + 1;
        DeliveryOutcome outcome = gameEngine.resolveDelivery(deliveryNumber, batterNumber, bowlerNumber, state, rules);

        Integer runsNeededAfter = currentInnings.getTargetRuns() != null
                ? Math.max(0, currentInnings.getTargetRuns() - outcome.totalRuns())
                : null;
        Integer ballsRemainingAfter = rules.isOversBased()
                ? Math.max(0, rules.getMaxBalls() - outcome.ballsFaced())
                : null;
        String richCommentary = matchEventEngine.generateRichCommentary(
                outcome.deliveryNumber(),
                outcome.batterNumber(),
                outcome.opponentNumber(),
                outcome.runsScored(),
                outcome.isWicket(),
                batter != null ? batter.getPlayerName() : "Batter",
                bowler != null ? bowler.getPlayerName() : "Bowler",
                false,
                null,
                outcome.totalRuns(),
                runsNeededAfter,
                ballsRemainingAfter
        );

        Delivery delivery = new Delivery(
                currentInnings,
                outcome.deliveryNumber(),
                outcome.batterNumber(),
                outcome.opponentNumber(),
                outcome.runsScored(),
                outcome.isWicket(),
                richCommentary
        );
        currentInnings.addDelivery(delivery);

        int resolvedInningsNum = currentInnings.getInningsNumber();
        if (outcome.isWicket() && bowler != null) {
            bowler.incrementWicketsTaken();
            matchService.recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "WICKET",
                    bowler.getId(), bowler.getPlayerName(), "WICKET!", richCommentary);
            emitSystemChat(match, roomCode, "🚨 WICKET! " + bowler.getPlayerName() + " dismissed " + batter.getPlayerName() + " (both picked " + batterNumber + ")!");
        } else if (outcome.runsScored() >= 6) {
            emitSystemChat(match, roomCode, "🔥 " + batter.getPlayerName() + " smashed " + outcome.runsScored() + " runs!");
        }

        currentInnings.setTotalRuns(outcome.totalRuns());
        currentInnings.setWicketsLost(outcome.wicketsLost());
        currentInnings.setBallsFaced(outcome.ballsFaced());

        session.pendingMoves.clear();
        long seq = session.eventSequence.incrementAndGet();

        MilestoneDto latestMilestone = !outcome.isWicket()
                ? matchService.recordCrossedMilestones(match, resolvedInningsNum, batter, runsBefore, outcome.totalRuns(), outcome.ballsFaced())
                : null;
        if (latestMilestone != null) {
            emitSystemChat(match, roomCode, "🎉 " + batter.getPlayerName() + " reached " + latestMilestone.milestoneRuns() + " runs!");
        }

        DeliveryDto deliveryDto = matchMapper.toDeliveryDto(delivery);
        OverSummaryDto completedOver = null;

        if (outcome.inningsCompleted()) {
            currentInnings.setStatus(InningsStatus.COMPLETED);
            currentInnings.setCompletionReason(outcome.inningsCompletionReason());
            batter.setFinalScore(outcome.totalRuns());
            batter.setWicketsLost(outcome.wicketsLost());
            batter.setBallsFaced(outcome.ballsFaced());

            completedOver = matchEventEngine.computeCompletedOver(match, currentInnings);
            if (completedOver != null) {
                matchService.recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "OVER_COMPLETED",
                        null, null, "OVER " + completedOver.overNumber() + " COMPLETED",
                        completedOver.runsInOver() + " runs, " + completedOver.wicketsInOver() + " wicket(s).");
            }
            if ("TARGET_CHASED".equals(outcome.inningsCompletionReason())) {
                matchService.recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "TARGET_REACHED",
                        batter.getId(), batter.getPlayerName(), "TARGET ACHIEVED!",
                        batter.getPlayerName() + " chased down the target!");
            }

            if (rules.isSingleInnings()) {
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());
                String summary = "Single Innings Complete! " + batter.getPlayerName() + " posted " +
                        outcome.totalRuns() + "/" + outcome.wicketsLost() + " (" + outcome.oversNotation() + " ov).";
                match.setResultSummary(summary);
                batter.setResult(MatchResultType.WON);
                if (batter.getUser() != null) match.setWinner(batter.getUser());
                updateStats(batter, true, false, false, batter.getFinalScore(), batter.getWicketsLost(), batter.getBallsFaced(), batter.getWicketsTaken());
                matchService.recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "MATCH_COMPLETED", null, null, "Match Complete", summary);
                emitSystemChat(match, roomCode, "🏆 " + summary);

                Match saved = matchRepository.saveAndFlush(match);
                MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false, latestMilestone, completedOver);
                WsGameEvent event = WsGameEvent.matchCompleted(roomCode, "Match Complete! " + summary, broadcastResponse)
                        .withSequenceAndDetails(seq, deliveryDto, completedOver, latestMilestone);
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false, latestMilestone, completedOver);
            }

            if (match.getCurrentInnings() == 1) {
                matchService.recordEvent(match, 1, outcome.deliveryNumber(), "INNINGS_COMPLETED",
                        batter.getId(), batter.getPlayerName(), "Innings 1 Complete",
                        batter.getPlayerName() + " posted " + outcome.totalRuns() + "/" + outcome.wicketsLost() + ".");
                int target = gameEngine.calculateTarget(outcome.totalRuns());
                match.setCurrentInnings(2);

                Innings innings2 = new Innings(match, 2, bowler, batter, target);
                innings2.setStatus(InningsStatus.IN_PROGRESS);
                match.addInnings(innings2);

                emitSystemChat(match, roomCode, "🏏 First innings complete! Target set: " + target + " runs.");
                Match saved = matchRepository.saveAndFlush(match);
                MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false, latestMilestone, completedOver);

                WsGameEvent event = WsGameEvent.inningsTransition(roomCode, "Innings 1 Over! Target to chase: " + target + " runs.", broadcastResponse)
                        .withSequenceAndDetails(seq, deliveryDto, completedOver, latestMilestone);
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false, latestMilestone, completedOver);
            } else {
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());
                finalizeMultiplayerResult(match);
                String endType = (match.getResultSummary() != null && match.getResultSummary().toLowerCase().contains("tied"))
                        ? "MATCH_TIED" : "MATCH_COMPLETED";
                matchService.recordEvent(match, 2, outcome.deliveryNumber(), endType, null, null,
                        endType.equals("MATCH_TIED") ? "Match Tied!" : "Match Complete", match.getResultSummary());
                emitSystemChat(match, roomCode, "🏆 Match Finished! " + match.getResultSummary());

                Match saved = matchRepository.saveAndFlush(match);
                MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false, latestMilestone, completedOver);

                WsGameEvent event = WsGameEvent.matchCompleted(roomCode, "Match Complete! " + match.getResultSummary(), broadcastResponse)
                        .withSequenceAndDetails(seq, deliveryDto, completedOver, latestMilestone);
                messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
                return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false, latestMilestone, completedOver);
            }
        }

        completedOver = matchEventEngine.computeCompletedOver(match, currentInnings);
        if (completedOver != null) {
            matchService.recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "OVER_COMPLETED",
                    null, null, "OVER " + completedOver.overNumber() + " COMPLETED",
                    completedOver.runsInOver() + " runs, " + completedOver.wicketsInOver() + " wicket(s).");
            emitSystemChat(match, roomCode, "Over " + completedOver.overNumber() + " completed — " + completedOver.runsInOver() + " runs, " + completedOver.wicketsInOver() + " wicket(s).");
        }

        Match saved = matchRepository.saveAndFlush(match);
        MatchResponse broadcastResponse = matchMapper.toMatchResponse(saved, null, null, false, latestMilestone, completedOver);
        WsGameEvent event = WsGameEvent.deliveryResolved(roomCode, richCommentary, deliveryDto, broadcastResponse)
                .withSequenceAndDetails(seq, deliveryDto, completedOver, latestMilestone);
        messagingTemplate.convertAndSend("/topic/match/" + roomCode, event);
        return matchMapper.toMatchResponse(saved, callerUserId, callerGuestToken, false, latestMilestone, completedOver);
    }

    public void recordPlayerActivity(String roomCode, Long matchPlayerId) {
        if (roomCode == null || matchPlayerId == null) return;
        String code = MatchService.normalizeRoomCode(roomCode);
        RoomSession session = getOrCreateSession(code);
        session.lastActivityAt.put(matchPlayerId, Instant.now());
        ScheduledFuture<?> pending = session.disconnectTimers.remove(matchPlayerId);
        if (pending != null) pending.cancel(false);
        if (session.disconnectedPlayerIds.remove(matchPlayerId)) {
            matchRepository.findByRoomCodeWithPlayers(code).ifPresent(match -> {
                match.getPlayers().stream()
                        .filter(p -> p.getId().equals(matchPlayerId))
                        .findFirst()
                        .ifPresent(p -> messagingTemplate.convertAndSend("/topic/match/" + code,
                                WsGameEvent.playerConnection(code, matchPlayerId, p.getPlayerName(), true, 0)));
            });
        }
    }

    public void handlePlayerConnected(String roomCode, Long matchPlayerId) {
        handlePlayerConnected(roomCode, matchPlayerId, null);
    }

    public void handlePlayerConnected(String roomCode, Long matchPlayerId, String wsSessionId) {
        if (roomCode == null || matchPlayerId == null) return;
        String code = MatchService.normalizeRoomCode(roomCode);
        RoomSession session = getOrCreateSession(code);
        if (wsSessionId != null && !wsSessionId.isBlank()) {
            session.activePlayerSessions
                    .computeIfAbsent(matchPlayerId, k -> ConcurrentHashMap.newKeySet())
                    .add(wsSessionId);
        }
        recordPlayerActivity(code, matchPlayerId);
    }

    public void handlePlayerDisconnected(String roomCode, Long matchPlayerId) {
        handlePlayerDisconnected(roomCode, matchPlayerId, null);
    }

    public void handlePlayerDisconnected(String roomCode, Long matchPlayerId, String wsSessionId) {
        if (roomCode == null || matchPlayerId == null) return;
        String code = MatchService.normalizeRoomCode(roomCode);
        RoomSession session = activeRooms.get(code);
        if (session == null) return;

        Set<String> activeSessions = session.activePlayerSessions.get(matchPlayerId);
        if (wsSessionId != null && activeSessions != null) {
            activeSessions.remove(wsSessionId);
        }
        // If another WebSocket session (e.g. LiveMatchPage opened before WaitingRoomPage closed) is still live, do not disconnect!
        if (activeSessions != null && !activeSessions.isEmpty()) {
            log.debug("Ignoring stale WS disconnect for player {} in room {} ({} active session(s) remain)",
                    matchPlayerId, code, activeSessions.size());
            return;
        }

        matchRepository.findByRoomCodeWithPlayers(code).ifPresent(match -> {
            if (match.getStatus() != MatchStatus.IN_PROGRESS) return;
            MatchPlayer p = match.getPlayers().stream().filter(mp -> mp.getId().equals(matchPlayerId)).findFirst().orElse(null);
            if (p == null) return;

            session.disconnectedPlayerIds.add(matchPlayerId);
            messagingTemplate.convertAndSend("/topic/match/" + code,
                    WsGameEvent.playerConnection(code, matchPlayerId, p.getPlayerName(), false, DISCONNECT_GRACE_SECONDS));

            ScheduledFuture<?> existing = session.disconnectTimers.remove(matchPlayerId);
            if (existing != null) existing.cancel(false);

            Long matchId = match.getId();
            Long userId = p.getUser() != null ? p.getUser().getId() : null;
            String guestToken = p.getGuestToken();

            ScheduledFuture<?> future = disconnectScheduler.schedule(() -> {
                try {
                    if (!session.disconnectedPlayerIds.contains(matchPlayerId)) return;
                    Set<String> currentWs = session.activePlayerSessions.get(matchPlayerId);
                    if (currentWs != null && !currentWs.isEmpty()) {
                        session.disconnectedPlayerIds.remove(matchPlayerId);
                        return;
                    }
                    Instant lastAct = session.lastActivityAt.get(matchPlayerId);
                    if (lastAct != null && Duration.between(lastAct, Instant.now()).getSeconds() < HTTP_ACTIVITY_SHIELD_SECONDS) {
                        log.info("Skipping disconnect forfeit for player {} in room {} — active over HTTP.", matchPlayerId, code);
                        session.disconnectedPlayerIds.remove(matchPlayerId);
                        return;
                    }
                    matchRepository.findById(matchId).ifPresent(m -> {
                        if (m.getStatus() == MatchStatus.IN_PROGRESS) {
                            log.info("Grace period expired for player {} in room {}; forfeiting.", matchPlayerId, code);
                            MatchResponse completed = matchService.forfeitMatch(matchId, userId, guestToken);
                            MatchResponse broadcast = matchService.getMatchByCode(code, null, null);
                            broadcastMatchCompleted(code, completed.resultSummary(), broadcast);
                        }
                    });
                } catch (Exception ex) {
                    log.warn("Disconnect grace forfeit error in room {}: {}", code, ex.getMessage());
                }
            }, DISCONNECT_GRACE_SECONDS, TimeUnit.SECONDS);
            session.disconnectTimers.put(matchPlayerId, future);
        });
    }

    @Transactional
    public Map<String, Object> requestRematch(Long matchId, Long userId, String guestToken) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        if (match.getMatchMode() != MatchMode.MULTIPLAYER) {
            throw new BadRequestException("Rematch requests are only for multiplayer matches.");
        }
        MatchPlayer caller = resolvePlayer(match, userId, guestToken);
        if (caller == null) throw new GameException("You are not a player in this match.");

        String code = MatchService.normalizeRoomCode(match.getRoomCode());
        RoomSession session = getOrCreateSession(code);

        if (session.rematchRequesterPlayerId != null && !session.rematchRequesterPlayerId.equals(caller.getId())) {
            // Mutual rematch request -> create immediately!
            return respondRematch(matchId, userId, guestToken, true);
        }

        session.rematchRequesterPlayerId = caller.getId();
        messagingTemplate.convertAndSend("/topic/match/" + code,
                WsGameEvent.rematchEvent(WsMessageType.REMATCH_OFFERED, code,
                        caller.getPlayerName() + " requested a rematch!", caller.getId(),
                        Map.of("requesterPlayerId", caller.getId(), "requesterName", caller.getPlayerName())));
        return Map.of("status", "OFFERED", "requesterPlayerId", caller.getId());
    }

    @Transactional
    public Map<String, Object> respondRematch(Long matchId, Long userId, String guestToken, boolean accept) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        MatchPlayer caller = resolvePlayer(match, userId, guestToken);
        if (caller == null) throw new GameException("You are not a player in this match.");

        String code = MatchService.normalizeRoomCode(match.getRoomCode());
        RoomSession session = getOrCreateSession(code);
        session.rematchRequesterPlayerId = null;

        if (!accept) {
            messagingTemplate.convertAndSend("/topic/match/" + code,
                    WsGameEvent.rematchEvent(WsMessageType.REMATCH_DECLINED, code,
                            caller.getPlayerName() + " declined the rematch.", caller.getId(), Map.of()));
            return Map.of("status", "DECLINED");
        }

        MatchResponse created = matchService.createRematchFromCompleted(matchId, userId, guestToken);
        messagingTemplate.convertAndSend("/topic/match/" + code,
                WsGameEvent.rematchEvent(WsMessageType.REMATCH_ACCEPTED, code,
                        "Rematch accepted! Moving to room " + created.roomCode() + "...", caller.getId(),
                        Map.of("newMatchId", created.id(), "newRoomCode", created.roomCode())));
        return Map.of("status", "ACCEPTED", "newMatchId", created.id(), "newRoomCode", created.roomCode());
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
            match.setResultSummary(p2.getPlayerName() + " won by " + wicketsRemaining + (wicketsRemaining == 1 ? " wicket!" : " wickets!"));
            p2.setResult(MatchResultType.WON);
            p1.setResult(MatchResultType.LOST);
            if (p2.getUser() != null) match.setWinner(p2.getUser());
        } else {
            int runsDeficit = score1 - score2;
            match.setResultSummary(p1.getPlayerName() + " won by " + runsDeficit + (runsDeficit == 1 ? " run!" : " runs!"));
            p1.setResult(MatchResultType.WON);
            p2.setResult(MatchResultType.LOST);
            if (p1.getUser() != null) match.setWinner(p1.getUser());
        }

        updateStats(p1, p1.getResult() == MatchResultType.WON, p1.getResult() == MatchResultType.LOST, tied,
                p1.getFinalScore(), p1.getWicketsLost(), p1.getBallsFaced(), p1.getWicketsTaken());
        updateStats(p2, p2.getResult() == MatchResultType.WON, p2.getResult() == MatchResultType.LOST, tied,
                p2.getFinalScore(), p2.getWicketsLost(), p2.getBallsFaced(), p2.getWicketsTaken());
    }

    private void updateStats(MatchPlayer player, boolean won, boolean lost, boolean tied, int runs, int wicketsLost, int ballsFaced, int wicketsTaken) {
        if (player.getUser() != null) {
            PlayerStatistics stats = playerStatisticsRepository.findByUserId(player.getUser().getId())
                    .orElseGet(() -> new PlayerStatistics(player.getUser()));
            stats.recordMatch(won, lost, tied, runs, wicketsLost, ballsFaced, wicketsTaken, false);
            PlayerStatistics saved = playerStatisticsRepository.save(stats);
            achievementService.evaluateAfterMatch(player.getUser(), saved, runs, wicketsTaken, won, false, null);
        }
    }

    private void emitSystemChat(Match match, String roomCode, String content) {
        try {
            ChatMessage msg = new ChatMessage(match, roomCode, null, "Arena Umpire", null, content, ChatMessageType.SYSTEM);
            ChatMessage saved = chatMessageRepository.save(msg);
            messagingTemplate.convertAndSend("/topic/chat/" + roomCode, Map.of(
                    "id", saved.getId(),
                    "roomCode", roomCode,
                    "senderName", "Arena Umpire",
                    "content", saved.getContent(),
                    "messageType", "SYSTEM",
                    "createdAt", saved.getCreatedAt().toString()
            ));
        } catch (Exception ex) {
            log.debug("System chat message skipped: {}", ex.getMessage());
        }
    }

    public void broadcastRoomUpdate(String roomCode, String message, MatchResponse matchResponse) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        long seq = getOrCreateSession(normalizedCode).eventSequence.incrementAndGet();
        WsGameEvent event = WsGameEvent.roomUpdate(normalizedCode, message, matchResponse)
                .withSequenceAndDetails(seq, null, null, null);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastTossResult(String roomCode, String message, Long winnerPlayerId, MatchResponse matchResponse) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        long seq = getOrCreateSession(normalizedCode).eventSequence.incrementAndGet();
        WsGameEvent event = WsGameEvent.tossResult(normalizedCode, message, matchResponse, winnerPlayerId)
                .withSequenceAndDetails(seq, null, null, null);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastMatchCompleted(String roomCode, String message, MatchResponse matchResponse) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        long seq = getOrCreateSession(normalizedCode).eventSequence.incrementAndGet();
        WsGameEvent event = WsGameEvent.matchCompleted(normalizedCode, message, matchResponse)
                .withSequenceAndDetails(seq, null, null, null);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, event);
    }

    public void broadcastError(String roomCode, String message, Long actorPlayerId) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, WsGameEvent.error(normalizedCode, message, actorPlayerId));
    }

    public void broadcastEmojiReaction(String roomCode, String emoji, String sender) {
        String normalizedCode = MatchService.normalizeRoomCode(roomCode);
        if (emoji == null || emoji.isBlank() || emoji.length() > 16) return;
        RoomSession session = getOrCreateSession(normalizedCode);
        String key = sender != null ? sender : "anon";
        Instant now = Instant.now();
        Instant prev = session.lastEmojiAt.get(key);
        if (prev != null && Duration.between(prev, now).toMillis() < EMOJI_COOLDOWN_MS) return;
        session.lastEmojiAt.put(key, now);
        messagingTemplate.convertAndSend("/topic/match/" + normalizedCode, WsGameEvent.emojiReaction(normalizedCode, emoji, sender));
    }
}
