package com.handcricket.arena.service;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.GameException;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.game.*;
import com.handcricket.arena.game.strategy.DeterministicOpponentStrategy;
import com.handcricket.arena.game.strategy.OpponentStrategy;
import com.handcricket.arena.game.strategy.RandomOpponentStrategy;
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
    private final MatchMapper matchMapper;
    private final RandomOpponentStrategy randomOpponentStrategy;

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
            MatchMapper matchMapper,
            RandomOpponentStrategy randomOpponentStrategy
    ) {
        this.matchRepository = matchRepository;
        this.matchPlayerRepository = matchPlayerRepository;
        this.inningsRepository = inningsRepository;
        this.deliveryRepository = deliveryRepository;
        this.userRepository = userRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.gameEngine = gameEngine;
        this.matchMapper = matchMapper;
        this.randomOpponentStrategy = randomOpponentStrategy;
    }

    @Transactional
    public MatchResponse createMatch(CreateMatchRequest request, Long userId, String username) {
        User user = (userId != null) ? userRepository.findById(userId).orElse(null) : null;
        String playerName = (user != null) ? user.getUsername() : (username != null ? username : "Player 1");

        boolean isComputer = request.matchMode() == MatchMode.COMPUTER;
        String roomCode = generateRoomCode();

        Match match = new Match(
                roomCode,
                request.matchMode(),
                request.formatType(),
                request.oversLimit(),
                request.wicketsLimit()
        );

        if (isComputer) {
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
            humanPlayer.setReady(true);

            MatchPlayer computerPlayer = new MatchPlayer(
                    match,
                    null,
                    "Computer AI",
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
            MatchPlayer hostPlayer = new MatchPlayer(match, user, playerName, false, 1);
            hostPlayer.setReady(true);
            match.addPlayer(hostPlayer);
        }

        Match savedMatch = matchRepository.save(match);
        return matchMapper.toMatchResponse(savedMatch, userId, false);
    }

    @Transactional
    public MatchResponse joinMatch(String roomCode, Long userId, String username) {
        Match match = matchRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match room not found with code: " + roomCode));

        if (match.getStatus() != MatchStatus.WAITING_FOR_PLAYERS) {
            // If already in match, allow reconnection
            if (userId != null && match.getPlayers().stream().anyMatch(p -> p.getUser() != null && userId.equals(p.getUser().getId()))) {
                return matchMapper.toMatchResponse(match, userId, false);
            }
            throw new BadRequestException("Match room is no longer open for new players.");
        }

        User user = (userId != null) ? userRepository.findById(userId).orElse(null) : null;
        String playerName = (user != null) ? user.getUsername() : (username != null ? username : "Player 2");

        // Check if player already joined
        boolean alreadyJoined = match.getPlayers().stream()
                .anyMatch(p -> p.getUser() != null && user != null && p.getUser().getId().equals(user.getId()));

        if (!alreadyJoined) {
            MatchPlayer guestPlayer = new MatchPlayer(match, user, playerName, false, 2);
            guestPlayer.setReady(true);
            match.addPlayer(guestPlayer);
            match.setStatus(MatchStatus.READY);
            matchRepository.save(match);
        }

        return matchMapper.toMatchResponse(match, userId, false);
    }

    @Transactional
    public MatchResponse startMultiplayerMatch(Long matchId, Long userId, Boolean hostBatsFirst) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));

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

        Match saved = matchRepository.save(match);
        return matchMapper.toMatchResponse(saved, userId, false);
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

        OpponentStrategy strategy = randomOpponentStrategy;
        int computerNumber = strategy.chooseNumber(
                currentInnings.getInningsNumber(),
                currentInnings.getTotalRuns(),
                currentInnings.getWicketsLost(),
                currentInnings.getTargetRuns(),
                !humanIsBatting
        );

        int batterNumber = humanIsBatting ? userNumber : computerNumber;
        int bowlerNumber = humanIsBatting ? computerNumber : userNumber;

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

        int nextDeliveryNumber = currentInnings.getDeliveries().size() + 1;
        DeliveryOutcome outcome = gameEngine.resolveDelivery(nextDeliveryNumber, batterNumber, bowlerNumber, state, rules);

        // Persist delivery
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

        // Update innings values
        currentInnings.setTotalRuns(outcome.totalRuns());
        currentInnings.setWicketsLost(outcome.wicketsLost());
        currentInnings.setBallsFaced(outcome.ballsFaced());

        if (outcome.inningsCompleted()) {
            currentInnings.setStatus(InningsStatus.COMPLETED);
            currentInnings.setCompletionReason(outcome.inningsCompletionReason());

            if (match.getCurrentInnings() == 1) {
                // First innings completed -> Setup second innings
                int target = gameEngine.calculateTarget(outcome.totalRuns());
                match.setCurrentInnings(2);

                // Update first batting player's final score
                currentInnings.getBattingPlayer().setFinalScore(outcome.totalRuns());
                currentInnings.getBattingPlayer().setWicketsLost(outcome.wicketsLost());
                currentInnings.getBattingPlayer().setBallsFaced(outcome.ballsFaced());

                // Reverse roles for innings 2
                MatchPlayer innings2Batting = currentInnings.getBowlingPlayer();
                MatchPlayer innings2Bowling = currentInnings.getBattingPlayer();

                Innings innings2 = new Innings(match, 2, innings2Batting, innings2Bowling, target);
                innings2.setStatus(InningsStatus.IN_PROGRESS);
                match.addInnings(innings2);
            } else {
                // Second innings completed -> Match completed!
                match.setStatus(MatchStatus.COMPLETED);
                match.setCompletedAt(Instant.now());

                currentInnings.getBattingPlayer().setFinalScore(outcome.totalRuns());
                currentInnings.getBattingPlayer().setWicketsLost(outcome.wicketsLost());
                currentInnings.getBattingPlayer().setBallsFaced(outcome.ballsFaced());

                // Determine winner
                finalizeMatchResult(match, outcome);
            }
        }

        Match savedMatch = matchRepository.save(match);
        MatchResponse matchResponse = matchMapper.toMatchResponse(savedMatch, userId, false);

        return new MoveResponse(
                match.getId(),
                currentInnings.getInningsNumber(),
                outcome.deliveryNumber(),
                outcome.batterNumber(),
                outcome.opponentNumber(),
                outcome.runsScored(),
                outcome.isWicket(),
                outcome.commentary(),
                outcome.oversNotation(),
                outcome.totalRuns(),
                outcome.wicketsLost(),
                outcome.inningsCompleted(),
                outcome.matchCompleted(),
                outcome.matchResultSummary(),
                matchResponse
        );
    }

    private void finalizeMatchResult(Match match, DeliveryOutcome outcome) {
        Innings inn1 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 1).findFirst().orElseThrow();
        Innings inn2 = match.getInnings().stream().filter(i -> i.getInningsNumber() == 2).findFirst().orElseThrow();

        MatchPlayer p1 = inn1.getBattingPlayer(); // batted 1st
        MatchPlayer p2 = inn2.getBattingPlayer(); // batted 2nd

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

        // Update player statistics in database
        updateStats(p1, p1.getResult() == MatchResultType.WON, p1.getResult() == MatchResultType.LOST, tied, p1.getFinalScore(), p1.getWicketsLost(), p1.getBallsFaced());
        updateStats(p2, p2.getResult() == MatchResultType.WON, p2.getResult() == MatchResultType.LOST, tied, p2.getFinalScore(), p2.getWicketsLost(), p2.getBallsFaced());
    }

    private void updateStats(MatchPlayer player, boolean won, boolean lost, boolean tied, int runs, int wicketsLost, int ballsFaced) {
        if (player.getUser() != null) {
            PlayerStatistics stats = playerStatisticsRepository.findByUserId(player.getUser().getId())
                    .orElseGet(() -> new PlayerStatistics(player.getUser()));
            stats.recordMatch(won, lost, tied, runs, wicketsLost, ballsFaced);
            playerStatisticsRepository.save(stats);
        }
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long matchId, Long userId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));
        return matchMapper.toMatchResponse(match, userId, false);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByCode(String roomCode, Long userId) {
        Match match = matchRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with room code: " + roomCode));
        return matchMapper.toMatchResponse(match, userId, false);
    }

    @Transactional(readOnly = true)
    public ScorecardResponse getScorecard(Long matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with id: " + matchId));
        return matchMapper.toScorecardResponse(match);
    }

    private String generateRoomCode() {
        StringBuilder sb = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            sb.append(ROOM_CHARS.charAt(secureRandom.nextInt(ROOM_CHARS.length())));
        }
        return sb.toString();
    }
}
