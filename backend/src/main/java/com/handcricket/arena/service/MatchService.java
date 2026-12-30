package com.handcricket.arena.service;

import com.handcricket.arena.ai.AIContext;
import com.handcricket.arena.ai.AIDifficulty;
import com.handcricket.arena.ai.AIPredictionResult;
import com.handcricket.arena.ai.AIProfileService;
import com.handcricket.arena.dto.*;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.GameException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.game.*;
import com.handcricket.arena.mapper.MatchMapper;
import com.handcricket.arena.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Random;

@Service
public class MatchService {

    private final MatchRepository matchRepository;
    private final MatchPlayerRepository matchPlayerRepository;
    private final InningsRepository inningsRepository;
    private final DeliveryRepository deliveryRepository;
    private final UserRepository userRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final GameEngine gameEngine;
    private final MatchEventEngine matchEventEngine;
    private final MatchMapper matchMapper;
    private final AIProfileService aiProfileService;
    private final AchievementService achievementService;
    private final MatchEventRepository matchEventRepository;
    private final MilestoneEventRepository milestoneEventRepository;

    private static final String ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final Random secureRandom = new SecureRandom();

    public MatchService(
            MatchRepository matchRepository,
            MatchPlayerRepository matchPlayerRepository,
            InningsRepository inningsRepository,
            DeliveryRepository deliveryRepository,
            UserRepository userRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            GameEngine gameEngine,
            MatchEventEngine matchEventEngine,
            MatchMapper matchMapper,
            AIProfileService aiProfileService,
            AchievementService achievementService,
            MatchEventRepository matchEventRepository,
            MilestoneEventRepository milestoneEventRepository
    ) {
        this.matchRepository = matchRepository;
        this.matchPlayerRepository = matchPlayerRepository;
        this.inningsRepository = inningsRepository;
        this.deliveryRepository = deliveryRepository;
        this.userRepository = userRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.gameEngine = gameEngine;
        this.matchEventEngine = matchEventEngine;
        this.matchMapper = matchMapper;
        this.aiProfileService = aiProfileService;
        this.achievementService = achievementService;
        this.matchEventRepository = matchEventRepository;
        this.milestoneEventRepository = milestoneEventRepository;
    }

    @Transactional
    public MatchResponse createMatch(CreateMatchRequest request, Long userId, String username) {
        return createMatch(request, userId, username, request.guestToken());
    }

    @Transactional
    public MatchResponse createMatch(CreateMatchRequest request, Long userId, String username, String guestToken) {
        User user = (userId != null) ? userRepository.findById(userId).orElse(null) : null;
        String requestedName = (request.playerName() != null && !request.playerName().trim().isEmpty())
                ? request.playerName().trim()
                : null;
        String playerName = (user != null)
                ? user.getDisplayName()
                : (requestedName != null ? requestedName : (username != null ? username : "Player 1"));

        String normalizedGuestToken = (user == null && guestToken != null && !guestToken.trim().isEmpty())
                ? guestToken.trim()
                : null;

        boolean isComputer = request.matchMode() == MatchMode.COMPUTER;
        String roomCode = generateRoomCode();
        int inningsCount = (request.inningsCount() != null && request.inningsCount() == 1) ? 1 : 2;
        boolean voiceEnabled = request.voiceChatEnabled() == null || request.voiceChatEnabled();

        Match match = new Match(
                roomCode,
                request.matchMode(),
                request.formatType(),
                request.oversLimit(),
                request.wicketsLimit()
        );
        match.setInningsCount(inningsCount);
        match.setVoiceChatEnabled(voiceEnabled);

        if (isComputer) {
            AIDifficulty diff = AIDifficulty.fromString(
                    request.aiDifficulty() != null ? request.aiDifficulty() : request.computerStrategy()
            );
            match.setAiDifficulty(diff.name());
            match.setStatus(MatchStatus.IN_PROGRESS);
            match.setStartedAt(Instant.now());

            boolean userBatsFirst = request.userBatsFirst() == null || request.userBatsFirst();

            MatchPlayer humanPlayer = new MatchPlayer(
                    match,
                    user,
                    playerName,
                    false,
                    userBatsFirst ? 1 : 2
            );
            humanPlayer.setGuestToken(normalizedGuestToken);
            humanPlayer.setReady(true);

            MatchPlayer computerPlayer = new MatchPlayer(
                    match,
                    null,
                    "Arena AI (" + diff.getLabel() + ")",
                    true,
                    userBatsFirst ? 2 : 1
            );
            computerPlayer.setReady(true);

            match.addPlayer(humanPlayer);
            match.addPlayer(computerPlayer);

            MatchPlayer firstBatting = userBatsFirst ? humanPlayer : computerPlayer;
            MatchPlayer firstBowling = userBatsFirst ? computerPlayer : humanPlayer;

            Innings innings1 = new Innings(match, 1, firstBatting, firstBowling, null);
            innings1.setStatus(InningsStatus.IN_PROGRESS);
            match.addInnings(innings1);
        } else {
            // Multiplayer room
            match.setStatus(MatchStatus.WAITING_FOR_PLAYERS);
            match.setRoomExpiresAt(Instant.now().plusSeconds(60 * 60 * 6)); // 6 hours
            MatchPlayer hostPlayer = new MatchPlayer(match, user, playerName, false, 1);
            hostPlayer.setGuestToken(normalizedGuestToken);
            hostPlayer.setReady(true);
            match.addPlayer(hostPlayer);
        }

        Match savedMatch = matchRepository.saveAndFlush(match);
        return matchMapper.toMatchResponse(savedMatch, userId, normalizedGuestToken, false);
    }

    @Transactional
    public MatchResponse joinMatch(String roomCode, Long userId, String username) {
        return joinMatch(roomCode, userId, username, null);
    }

    @Transactional
    public MatchResponse joinMatch(String roomCode, Long userId, String username, String guestToken) {
        String normalizedCode = normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match room not found with code: " + normalizedCode));

        if (match.getRoomExpiresAt() != null && match.getRoomExpiresAt().isBefore(Instant.now())
                && match.getStatus() == MatchStatus.WAITING_FOR_PLAYERS) {
            match.setStatus(MatchStatus.ABANDONED);
            matchRepository.save(match);
            throw new BadRequestException("This match room has expired.");
        }

        User user = (userId != null) ? userRepository.findById(userId).orElse(null) : null;
        String normalizedGuestToken = (user == null && guestToken != null && !guestToken.trim().isEmpty())
                ? guestToken.trim()
                : null;

        boolean alreadyJoined = isPlayerInMatch(match, userId, normalizedGuestToken);
        if (alreadyJoined) {
            return matchMapper.toMatchResponse(match, userId, normalizedGuestToken, false);
        }

        if (match.getStatus() != MatchStatus.WAITING_FOR_PLAYERS || match.getPlayers().size() >= 2) {
            throw new BadRequestException("Match room is full or no longer open for new players.");
        }

        String playerName = (user != null)
                ? user.getDisplayName()
                : (username != null && !username.trim().isEmpty() ? username.trim() : "Player 2");

        MatchPlayer challenger = new MatchPlayer(match, user, playerName, false, 2);
        challenger.setGuestToken(normalizedGuestToken);
        challenger.setReady(true);
        match.addPlayer(challenger);
        match.setStatus(MatchStatus.READY);
        Match saved = matchRepository.saveAndFlush(match);

        return matchMapper.toMatchResponse(saved, userId, normalizedGuestToken, false);
    }

    @Transactional
    public MatchResponse toggleReady(String roomCode, Long userId, String guestToken, boolean ready) {
        String normalizedCode = normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match room not found: " + normalizedCode));
        MatchPlayer player = findMatchPlayer(match, userId, guestToken);
        if (player == null) {
            throw new GameException("You are not a participant in this room.");
        }
        player.setReady(ready);
        Match saved = matchRepository.saveAndFlush(match);
        return matchMapper.toMatchResponse(saved, userId, guestToken, false);
    }

    @Transactional
    public MatchResponse startMultiplayerMatch(Long matchId, Long userId, Boolean hostBatsFirst) {
        return startMultiplayerMatch(matchId, userId, null, hostBatsFirst);
    }

    @Transactional
    public MatchResponse startMultiplayerMatch(Long matchId, Long userId, String guestToken, Boolean hostBatsFirst) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));

        String normalizedGuestToken = (userId == null && guestToken != null && !guestToken.trim().isEmpty())
                ? guestToken.trim()
                : null;

        if (match.getStatus() == MatchStatus.IN_PROGRESS) {
            return matchMapper.toMatchResponse(match, userId, normalizedGuestToken, false);
        }

        if (match.getStatus() != MatchStatus.READY && match.getStatus() != MatchStatus.WAITING_FOR_PLAYERS) {
            throw new BadRequestException("Match cannot be started in status: " + match.getStatus());
        }

        if (match.getPlayers().size() < 2) {
            throw new BadRequestException("Cannot start match. Awaiting second player.");
        }

        boolean hostBats = (hostBatsFirst == null || hostBatsFirst);
        MatchPlayer p1 = match.getPlayers().get(0);
        MatchPlayer p2 = match.getPlayers().get(1);

        p1.setBattingOrder(hostBats ? 1 : 2);
        p2.setBattingOrder(hostBats ? 2 : 1);

        MatchPlayer batting = hostBats ? p1 : p2;
        MatchPlayer bowling = hostBats ? p2 : p1;

        Innings innings1 = new Innings(match, 1, batting, bowling, null);
        innings1.setStatus(InningsStatus.IN_PROGRESS);
        match.addInnings(innings1);

        match.setStatus(MatchStatus.IN_PROGRESS);
        match.setCurrentInnings(1);
        match.setStartedAt(Instant.now());

        Match saved = matchRepository.saveAndFlush(match);
        recordEvent(saved, 1, null, "MATCH_STARTED", null, null, "Match Started!", "Innings 1 is now live.");
        return matchMapper.toMatchResponse(saved, userId, normalizedGuestToken, false);
    }

    @Transactional
    public MatchResponse performToss(String roomCode, Long userId, String guestToken) {
        String normalizedCode = normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match room not found: " + normalizedCode));

        if (match.getStatus() == MatchStatus.IN_PROGRESS || match.getStatus() == MatchStatus.COMPLETED) {
            throw new BadRequestException("Toss cannot be performed after the match has started.");
        }
        if (match.getPlayers().size() < 2) {
            throw new BadRequestException("Both players must join the room before flipping the toss.");
        }
        if (findMatchPlayer(match, userId, guestToken) == null) {
            throw new GameException("You are not a participant in this room.");
        }

        MatchPlayer winner = match.getPlayers().get(secureRandom.nextInt(match.getPlayers().size()));
        match.setTossWinnerPlayerId(winner.getId());
        match.setTossDecision(null);
        Match saved = matchRepository.saveAndFlush(match);
        recordEvent(saved, 1, null, "TOSS_WON", winner.getId(), winner.getPlayerName(),
                "Toss Winner!", winner.getPlayerName() + " won the toss and will choose to bat or bowl.");
        return matchMapper.toMatchResponse(saved, userId, guestToken, false);
    }

    @Transactional
    public MatchResponse submitTossDecision(String roomCode, Long userId, String guestToken, String decision) {
        String normalizedCode = normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match room not found: " + normalizedCode));

        if (match.getStatus() == MatchStatus.IN_PROGRESS) {
            return matchMapper.toMatchResponse(match, userId, guestToken, false);
        }
        if (match.getTossWinnerPlayerId() == null) {
            throw new BadRequestException("Perform the toss first before selecting bat or bowl.");
        }
        MatchPlayer caller = findMatchPlayer(match, userId, guestToken);
        if (caller == null || !caller.getId().equals(match.getTossWinnerPlayerId())) {
            throw new GameException("Only the toss winner can choose to bat or bowl.");
        }
        String normDecision = decision == null ? "" : decision.trim().toUpperCase();
        if (!normDecision.equals("BAT") && !normDecision.equals("BOWL")) {
            throw new BadRequestException("Decision must be BAT or BOWL.");
        }

        match.setTossDecision(normDecision);
        boolean winnerIsHost = match.getPlayers().get(0).getId().equals(caller.getId());
        boolean hostBatsFirst = (winnerIsHost && normDecision.equals("BAT"))
                || (!winnerIsHost && normDecision.equals("BOWL"));
        recordEvent(match, 1, null, "TOSS_DECISION", caller.getId(), caller.getPlayerName(),
                "Toss Decision", caller.getPlayerName() + " elected to " + normDecision + " first.");
        return startMultiplayerMatch(match.getId(), userId, guestToken, hostBatsFirst);
    }

    @Transactional
    public MatchResponse createRematchFromCompleted(Long matchId, Long userId, String guestToken) {
        Match prev = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        if (prev.getMatchMode() != MatchMode.MULTIPLAYER) {
            throw new BadRequestException("Rematch rooms are only supported for multiplayer matches.");
        }
        if (prev.getPlayers().size() < 2) {
            throw new BadRequestException("Both original players are required for a rematch.");
        }

        String roomCode = generateRoomCode();
        Match next = new Match(roomCode, MatchMode.MULTIPLAYER, prev.getFormatType(), prev.getOversLimit(), prev.getWicketsLimit());
        next.setInningsCount(prev.getInningsCount());
        next.setVoiceChatEnabled(prev.isVoiceChatEnabled());
        next.setRematchParentMatchId(prev.getId());
        next.setStatus(MatchStatus.READY);
        next.setRoomExpiresAt(Instant.now().plusSeconds(60 * 60 * 6));

        for (int i = 0; i < prev.getPlayers().size(); i++) {
            MatchPlayer oldP = prev.getPlayers().get(i);
            MatchPlayer np = new MatchPlayer(next, oldP.getUser(), oldP.getPlayerName(), oldP.isComputer(), i + 1);
            np.setGuestToken(oldP.getGuestToken());
            np.setReady(true);
            next.addPlayer(np);
        }

        Match saved = matchRepository.saveAndFlush(next);
        return matchMapper.toMatchResponse(saved, userId, guestToken, false);
    }

    public MilestoneDto recordCrossedMilestones(Match match, int inningsNumber, MatchPlayer batter, int runsBefore, int runsAfter, int ballsFaced) {
        if (match == null || batter == null) return null;
        List<Integer> crossed = matchEventEngine.detectCrossedMilestones(runsBefore, runsAfter);
        MilestoneDto highest = null;
        for (int threshold : crossed) {
            boolean exists = milestoneEventRepository.existsByMatchIdAndInningsNumberAndMatchPlayerIdAndMilestoneRuns(
                    match.getId(), inningsNumber, batter.getId(), threshold);
            if (!exists) {
                MilestoneEvent saved = milestoneEventRepository.saveAndFlush(
                        new MilestoneEvent(match, inningsNumber, batter, threshold, runsAfter, ballsFaced));
                String eventType = matchEventEngine.milestoneEventType(threshold);
                String title = matchEventEngine.milestoneTitle(threshold);
                recordEvent(match, inningsNumber, ballsFaced, eventType, batter.getId(), batter.getPlayerName(),
                        title, batter.getPlayerName() + " reached " + threshold + " runs in " + ballsFaced + " balls!");
                highest = matchMapper.toMilestoneDto(saved);
            }
        }
        return highest;
    }

    public MatchEvent recordEvent(Match match, int inningsNumber, Integer deliveryNumber, String eventType,
                                  Long actorPlayerId, String actorName, String title, String message) {
        if (match == null || match.getId() == null) return null;
        long nextSeq = matchEventRepository.countByMatchId(match.getId()) + 1;
        return matchEventRepository.save(new MatchEvent(
                match, inningsNumber, deliveryNumber, eventType, actorPlayerId, actorName, title, message, null, nextSeq
        ));
    }

    @Transactional
    public MoveResponse submitMoveComputer(Long matchId, Long userId, MoveRequest request) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));

        if (match.getStatus() != MatchStatus.IN_PROGRESS) {
            throw new GameException("Match is not in progress. Current status: " + match.getStatus());
        }

        int userNumber = request.number();
        if (userNumber < 1 || userNumber > 10) {
            throw new BadRequestException("Move must be between 1 and 10.");
        }

        Innings currentInnings = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == match.getCurrentInnings())
                .findFirst()
                .orElseThrow(() -> new GameException("Current innings state not found."));

        MatchPlayer human = match.getPlayers().stream().filter(p -> !p.isComputer()).findFirst().orElseThrow();
        MatchPlayer computer = match.getPlayers().stream().filter(MatchPlayer::isComputer).findFirst().orElseThrow();

        boolean humanIsBatting = currentInnings.getBattingPlayer().getId().equals(human.getId());
        Long profileUserId = human.getUser() != null ? human.getUser().getId() : userId;

        MatchRuleConfig rules = new MatchRuleConfig(
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getInningsCount()
        );

        AIDifficulty difficulty = AIDifficulty.fromString(match.getAiDifficulty());
        List<Delivery> priorDeliveries = currentInnings.getDeliveries();
        Integer lastUserNumber = null;
        Integer prevUserNumber = null;
        if (!priorDeliveries.isEmpty()) {
            Delivery last = priorDeliveries.get(priorDeliveries.size() - 1);
            lastUserNumber = humanIsBatting ? last.getBatterNumber() : last.getOpponentNumber();
        }
        if (priorDeliveries.size() >= 2) {
            Delivery prev = priorDeliveries.get(priorDeliveries.size() - 2);
            prevUserNumber = humanIsBatting ? prev.getBatterNumber() : prev.getOpponentNumber();
        }

        AIContext aiContext = new AIContext(
                currentInnings.getInningsNumber(),
                currentInnings.getTotalRuns(),
                currentInnings.getWicketsLost(),
                currentInnings.getBallsFaced(),
                currentInnings.getTargetRuns(),
                rules.getMaxBalls(),
                rules.getMaxWickets(),
                !humanIsBatting,
                lastUserNumber,
                prevUserNumber,
                difficulty
        );

        AIPredictionResult prediction = aiProfileService.predictMove(profileUserId, aiContext);
        int computerNumber = prediction.chosenNumber();

        int batterNumber = humanIsBatting ? userNumber : computerNumber;
        int bowlerNumber = humanIsBatting ? computerNumber : userNumber;

        InningsState state = new InningsState(
                currentInnings.getInningsNumber(),
                currentInnings.getTotalRuns(),
                currentInnings.getWicketsLost(),
                currentInnings.getBallsFaced(),
                currentInnings.getTargetRuns(),
                currentInnings.getStatus(),
                currentInnings.getCompletionReason()
        );

        int nextDeliveryNumber = priorDeliveries.size() + 1;

        // Idempotency guard: ignore stale/duplicate clientDeliveryIndex submissions safely
        if (request.clientDeliveryIndex() != null && request.clientDeliveryIndex() != nextDeliveryNumber) {
            MatchResponse currentState = matchMapper.toMatchResponse(match, userId, false);
            Delivery last = priorDeliveries.isEmpty() ? null : priorDeliveries.get(priorDeliveries.size() - 1);
            return new MoveResponse(
                    match.getId(),
                    currentInnings.getInningsNumber(),
                    last != null ? last.getDeliveryNumber() : 0,
                    last != null ? last.getBatterNumber() : 0,
                    last != null ? last.getOpponentNumber() : 0,
                    last != null ? last.getRunsScored() : 0,
                    last != null && last.isWicket(),
                    last != null ? last.getCommentary() : "Already processed.",
                    CricketNotationHelper.toOversNotation(currentInnings.getBallsFaced()),
                    currentInnings.getTotalRuns(),
                    currentInnings.getWicketsLost(),
                    currentInnings.getStatus() == InningsStatus.COMPLETED,
                    match.getStatus() == MatchStatus.COMPLETED,
                    match.getResultSummary(),
                    currentState
            );
        }

        int runsBefore = currentInnings.getTotalRuns();
        DeliveryOutcome outcome = gameEngine.resolveDelivery(nextDeliveryNumber, batterNumber, bowlerNumber, state, rules);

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
                currentInnings.getBattingPlayer().getPlayerName(),
                currentInnings.getBowlingPlayer().getPlayerName(),
                true,
                match.getAiDifficulty(),
                outcome.totalRuns(),
                runsNeededAfter,
                ballsRemainingAfter
        );

        // Update persistent AI learning profile AFTER delivery is resolved
        aiProfileService.recordOutcome(profileUserId, match, aiContext, userNumber, prediction);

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

        if (outcome.isWicket() && currentInnings.getBowlingPlayer() != null) {
            currentInnings.getBowlingPlayer().incrementWicketsTaken();
        }

        currentInnings.setTotalRuns(outcome.totalRuns());
        currentInnings.setWicketsLost(outcome.wicketsLost());
        currentInnings.setBallsFaced(outcome.ballsFaced());

        int resolvedInningsNum = currentInnings.getInningsNumber();
        MatchPlayer resolvedBatter = currentInnings.getBattingPlayer();

        if (outcome.isWicket()) {
            recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "WICKET",
                    currentInnings.getBowlingPlayer().getId(), currentInnings.getBowlingPlayer().getPlayerName(),
                    "WICKET!", richCommentary);
        }

        // Persist individual batter milestone (works for BOTH Human AND AI batters!)
        MilestoneDto latestMilestone = !outcome.isWicket()
                ? recordCrossedMilestones(match, resolvedInningsNum, resolvedBatter, runsBefore, outcome.totalRuns(), outcome.ballsFaced())
                : null;

        OverSummaryDto completedOver = null;
        if (outcome.inningsCompleted()) {
            currentInnings.setStatus(InningsStatus.COMPLETED);
            currentInnings.setCompletionReason(outcome.inningsCompletionReason());

            currentInnings.getBattingPlayer().setFinalScore(outcome.totalRuns());
            currentInnings.getBattingPlayer().setWicketsLost(outcome.wicketsLost());
            currentInnings.getBattingPlayer().setBallsFaced(outcome.ballsFaced());

            completedOver = matchEventEngine.computeCompletedOver(match, currentInnings);
            if (completedOver != null) {
                recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "OVER_COMPLETED",
                        null, null, "OVER " + completedOver.overNumber() + " COMPLETED",
                        completedOver.runsInOver() + " runs, " + completedOver.wicketsInOver() + " wicket(s).");
            }
            if ("TARGET_CHASED".equals(outcome.inningsCompletionReason())) {
                recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "TARGET_REACHED",
                        resolvedBatter.getId(), resolvedBatter.getPlayerName(), "TARGET ACHIEVED!",
                        resolvedBatter.getPlayerName() + " chased down the target!");
            }

            if (rules.isSingleInnings()) {
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());
                finalizeSingleInningsResult(match, currentInnings);
                recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "MATCH_COMPLETED",
                        null, null, "Match Complete", match.getResultSummary());
            } else if (match.getCurrentInnings() == 1) {
                recordEvent(match, 1, outcome.deliveryNumber(), "INNINGS_COMPLETED",
                        resolvedBatter.getId(), resolvedBatter.getPlayerName(), "Innings 1 Complete",
                        resolvedBatter.getPlayerName() + " posted " + outcome.totalRuns() + "/" + outcome.wicketsLost() + ".");
                int target = gameEngine.calculateTarget(outcome.totalRuns());
                match.setCurrentInnings(2);

                MatchPlayer innings2Batting = currentInnings.getBowlingPlayer();
                MatchPlayer innings2Bowling = currentInnings.getBattingPlayer();

                Innings innings2 = new Innings(match, 2, innings2Batting, innings2Bowling, target);
                innings2.setStatus(InningsStatus.IN_PROGRESS);
                match.addInnings(innings2);
            } else {
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());
                finalizeMatchResult(match);
                String endType = (match.getResultSummary() != null && match.getResultSummary().toLowerCase().contains("tied"))
                        ? "MATCH_TIED" : "MATCH_COMPLETED";
                recordEvent(match, 2, outcome.deliveryNumber(), endType,
                        null, null, endType.equals("MATCH_TIED") ? "Match Tied!" : "Match Complete", match.getResultSummary());
            }
        } else {
            completedOver = matchEventEngine.computeCompletedOver(match, currentInnings);
            if (completedOver != null) {
                recordEvent(match, resolvedInningsNum, outcome.deliveryNumber(), "OVER_COMPLETED",
                        null, null, "OVER " + completedOver.overNumber() + " COMPLETED",
                        completedOver.runsInOver() + " runs, " + completedOver.wicketsInOver() + " wicket(s).");
            }
        }

        Match savedMatch = matchRepository.saveAndFlush(match);
        MatchResponse matchResponse = matchMapper.toMatchResponse(savedMatch, userId, null, false, latestMilestone, completedOver);

        return new MoveResponse(
                match.getId(),
                currentInnings.getInningsNumber(),
                outcome.deliveryNumber(),
                outcome.batterNumber(),
                outcome.opponentNumber(),
                outcome.runsScored(),
                outcome.isWicket(),
                richCommentary,
                outcome.oversNotation(),
                outcome.totalRuns(),
                outcome.wicketsLost(),
                outcome.inningsCompleted(),
                outcome.matchCompleted(),
                outcome.matchResultSummary(),
                matchResponse
        );
    }

    private void finalizeSingleInningsResult(Match match, Innings inn1) {
        MatchPlayer batter = inn1.getBattingPlayer();
        String summary = "Single Innings Complete! " + batter.getPlayerName() + " posted " +
                inn1.getTotalRuns() + "/" + inn1.getWicketsLost() + " (" +
                CricketNotationHelper.toOversNotation(inn1.getBallsFaced()) + " ov).";
        match.setResultSummary(summary);
        batter.setResult(MatchResultType.WON);
        if (batter.getUser() != null) {
            match.setWinner(batter.getUser());
        }
        boolean isAi = match.getMatchMode() == MatchMode.COMPUTER;
        updateStatsAndAchievements(batter, true, false, false, batter.getFinalScore(),
                batter.getWicketsLost(), batter.getBallsFaced(), batter.getWicketsTaken(), isAi, match.getAiDifficulty());
    }

    private void finalizeMatchResult(Match match) {
        Innings inn1 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 1).findFirst().orElseThrow();
        Innings inn2 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 2).findFirst().orElseThrow();

        MatchPlayer p1 = inn1.getBattingPlayer();
        MatchPlayer p2 = inn2.getBattingPlayer();

        int score1 = inn1.getTotalRuns();
        int score2 = inn2.getTotalRuns();

        boolean p2Won = score2 > score1;
        boolean tied = score1 == score2;

        if (tied) {
            match.setResultSummary("Match Tied! Both teams scored " + score1 + " runs.");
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

        boolean isAi = match.getMatchMode() == MatchMode.COMPUTER;
        updateStatsAndAchievements(p1, p1.getResult() == MatchResultType.WON, p1.getResult() == MatchResultType.LOST, tied,
                p1.getFinalScore(), p1.getWicketsLost(), p1.getBallsFaced(), p1.getWicketsTaken(), isAi, match.getAiDifficulty());
        updateStatsAndAchievements(p2, p2.getResult() == MatchResultType.WON, p2.getResult() == MatchResultType.LOST, tied,
                p2.getFinalScore(), p2.getWicketsLost(), p2.getBallsFaced(), p2.getWicketsTaken(), isAi, match.getAiDifficulty());
    }

    private void updateStatsAndAchievements(MatchPlayer player, boolean won, boolean lost, boolean tied,
                                            int runs, int wicketsLost, int ballsFaced, int wicketsTaken,
                                            boolean isAiMatch, String aiDifficulty) {
        if (player.getUser() != null) {
            PlayerStatistics stats = playerStatisticsRepository.findByUserId(player.getUser().getId())
                    .orElseGet(() -> new PlayerStatistics(player.getUser()));
            stats.recordMatch(won, lost, tied, runs, wicketsLost, ballsFaced, wicketsTaken, isAiMatch);
            PlayerStatistics savedStats = playerStatisticsRepository.save(stats);
            achievementService.evaluateAfterMatch(player.getUser(), savedStats, runs, wicketsTaken, won, isAiMatch, aiDifficulty);
        }
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long matchId, Long userId) {
        return getMatchById(matchId, userId, null, false);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long matchId, Long userId, String guestToken) {
        return getMatchById(matchId, userId, guestToken, false);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long matchId, Long userId, String guestToken, boolean opponentMoveLocked) {
        return getMatchById(matchId, userId, guestToken, false, opponentMoveLocked);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long matchId, Long userId, String guestToken, boolean myMoveLocked, boolean opponentMoveLocked) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));
        return matchMapper.toMatchResponse(match, userId, guestToken, myMoveLocked, opponentMoveLocked, null, null);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByCode(String roomCode, Long userId) {
        return getMatchByCode(roomCode, userId, null, false, false);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByCode(String roomCode, Long userId, String guestToken) {
        return getMatchByCode(roomCode, userId, guestToken, false, false);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByCode(String roomCode, Long userId, String guestToken, boolean opponentMoveLocked) {
        return getMatchByCode(roomCode, userId, guestToken, false, opponentMoveLocked);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByCode(String roomCode, Long userId, String guestToken, boolean myMoveLocked, boolean opponentMoveLocked) {
        String normalizedCode = normalizeRoomCode(roomCode);
        Match match = matchRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with room code: " + normalizedCode));
        return matchMapper.toMatchResponse(match, userId, guestToken, myMoveLocked, opponentMoveLocked, null, null);
    }

    @Transactional(readOnly = true)
    public Long resolveCallerPlayerId(Long matchId, Long userId, String guestToken) {
        Match match = matchRepository.findById(matchId).orElse(null);
        if (match == null) return null;
        MatchPlayer player = findMatchPlayer(match, userId, guestToken);
        return player != null ? player.getId() : null;
    }

    @Transactional
    public MatchResponse forfeitMatch(Long matchId, Long userId, String guestToken) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));

        if (match.getStatus() == MatchStatus.COMPLETED) {
            return matchMapper.toMatchResponse(match, userId, guestToken, false);
        }

        MatchPlayer forfeiter = findMatchPlayer(match, userId, guestToken);
        if (forfeiter == null) {
            throw new GameException("You are not a player in this match.");
        }

        MatchPlayer winner = match.getPlayers().stream()
                .filter(p -> !p.getId().equals(forfeiter.getId()))
                .findFirst()
                .orElse(null);

        match.setStatus(MatchStatus.COMPLETED);
        match.setCompletedAt(Instant.now());

        boolean isAi = match.getMatchMode() == MatchMode.COMPUTER;
        if (winner != null) {
            match.setResultSummary(winner.getPlayerName() + " won by forfeit (" + forfeiter.getPlayerName() + " exited).");
            winner.setResult(MatchResultType.WON);
            forfeiter.setResult(MatchResultType.LOST);
            if (winner.getUser() != null) {
                match.setWinner(winner.getUser());
            }
            updateStatsAndAchievements(winner, true, false, false, winner.getFinalScore(),
                    winner.getWicketsLost(), winner.getBallsFaced(), winner.getWicketsTaken(), isAi, match.getAiDifficulty());
            updateStatsAndAchievements(forfeiter, false, true, false, forfeiter.getFinalScore(),
                    forfeiter.getWicketsLost(), forfeiter.getBallsFaced(), forfeiter.getWicketsTaken(), isAi, match.getAiDifficulty());
        } else {
            match.setResultSummary(forfeiter.getPlayerName() + " forfeited the match.");
            forfeiter.setResult(MatchResultType.LOST);
        }

        Match saved = matchRepository.saveAndFlush(match);
        return matchMapper.toMatchResponse(saved, userId, guestToken, false);
    }

    @Transactional(readOnly = true)
    public ScorecardResponse getScorecard(Long matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));
        return matchMapper.toScorecardResponse(match);
    }

    public boolean isPlayerInMatch(Match match, Long userId, String guestToken) {
        return findMatchPlayer(match, userId, guestToken) != null;
    }

    public MatchPlayer findMatchPlayer(Match match, Long userId, String guestToken) {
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

    public static String normalizeRoomCode(String roomCode) {
        return roomCode == null ? "" : roomCode.trim().toUpperCase();
    }

    private String generateRoomCode() {
        StringBuilder sb = new StringBuilder("HCA-");
        for (int i = 0; i < 5; i++) {
            sb.append(ROOM_CHARS.charAt(secureRandom.nextInt(ROOM_CHARS.length())));
        }
        return sb.toString();
    }
}
