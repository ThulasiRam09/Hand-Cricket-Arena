package com.handcricket.arena.mapper;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.game.*;
import com.handcricket.arena.repository.MatchEventRepository;
import com.handcricket.arena.repository.MilestoneEventRepository;
import com.handcricket.arena.service.OnlinePresenceService;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class MatchMapper {

    private final MatchEventEngine matchEventEngine;
    private final MilestoneEventRepository milestoneEventRepository;
    private final MatchEventRepository matchEventRepository;
    private final OnlinePresenceService onlinePresenceService;

    public MatchMapper(
            MatchEventEngine matchEventEngine,
            MilestoneEventRepository milestoneEventRepository,
            MatchEventRepository matchEventRepository,
            OnlinePresenceService onlinePresenceService
    ) {
        this.matchEventEngine = matchEventEngine;
        this.milestoneEventRepository = milestoneEventRepository;
        this.matchEventRepository = matchEventRepository;
        this.onlinePresenceService = onlinePresenceService;
    }

    public DeliveryDto toDeliveryDto(Delivery delivery) {
        if (delivery == null) return null;
        return new DeliveryDto(
                delivery.getDeliveryNumber(),
                delivery.getBatterNumber(),
                delivery.getOpponentNumber(),
                delivery.getRunsScored(),
                delivery.isWicket(),
                delivery.getCommentary(),
                delivery.getCreatedAt()
        );
    }

    public InningsDto toInningsDto(Innings innings) {
        if (innings == null) return null;
        List<DeliveryDto> deliveries = innings.getDeliveries() != null
                ? innings.getDeliveries().stream().map(this::toDeliveryDto).toList()
                : Collections.emptyList();

        String battingName = innings.getBattingPlayer() != null ? innings.getBattingPlayer().getPlayerName() : "Unknown";
        Long battingId = innings.getBattingPlayer() != null ? innings.getBattingPlayer().getId() : null;
        String bowlingName = innings.getBowlingPlayer() != null ? innings.getBowlingPlayer().getPlayerName() : "Unknown";
        Long bowlingId = innings.getBowlingPlayer() != null ? innings.getBowlingPlayer().getId() : null;

        return new InningsDto(
                innings.getId(),
                innings.getInningsNumber(),
                battingName,
                battingId,
                bowlingName,
                bowlingId,
                innings.getTotalRuns(),
                innings.getWicketsLost(),
                innings.getBallsFaced(),
                CricketNotationHelper.toOversNotation(innings.getBallsFaced()),
                innings.getTargetRuns(),
                innings.getStatus(),
                innings.getCompletionReason(),
                deliveries
        );
    }

    public MatchPlayerDto toMatchPlayerDto(MatchPlayer mp) {
        if (mp == null) return null;
        Long userId = mp.getUser() != null ? mp.getUser().getId() : null;
        String avatarUrl = mp.getUser() != null ? mp.getUser().getAvatarUrl() : null;
        boolean online = mp.isComputer() || (userId != null && onlinePresenceService.isOnline(userId, mp.getUser().getLastActiveAt()));
        return new MatchPlayerDto(
                mp.getId(),
                userId,
                mp.getPlayerName(),
                avatarUrl,
                mp.isComputer(),
                mp.getBattingOrder() != null ? mp.getBattingOrder() : 1,
                mp.getFinalScore(),
                mp.getWicketsLost(),
                mp.getBallsFaced(),
                mp.getWicketsTaken(),
                mp.isReady(),
                online,
                mp.getResult()
        );
    }

    public MilestoneDto toMilestoneDto(MilestoneEvent me) {
        if (me == null) return null;
        String avatarUrl = (me.getMatchPlayer() != null && me.getMatchPlayer().getUser() != null)
                ? me.getMatchPlayer().getUser().getAvatarUrl()
                : null;
        Long playerId = me.getMatchPlayer() != null ? me.getMatchPlayer().getId() : null;
        return new MilestoneDto(
                me.getId(),
                me.getInningsNumber(),
                playerId,
                me.getPlayerName(),
                avatarUrl,
                me.isComputer(),
                me.getMilestoneRuns(),
                matchEventEngine.milestoneTier(me.getMilestoneRuns()),
                me.getScoreAtMilestone(),
                me.getBallsAtMilestone(),
                me.getCreatedAt()
        );
    }

    public MatchEventDto toMatchEventDto(MatchEvent ev) {
        if (ev == null) return null;
        return new MatchEventDto(
                ev.getId(),
                ev.getInningsNumber(),
                ev.getDeliveryNumber(),
                ev.getEventType(),
                ev.getActorPlayerId(),
                ev.getActorName(),
                ev.getTitle(),
                ev.getMessage(),
                ev.getSequenceNumber(),
                ev.getCreatedAt()
        );
    }

    public MatchResponse toMatchResponse(Match match, Long currentUserId, boolean opponentMoveLocked) {
        return toMatchResponse(match, currentUserId, null, false, opponentMoveLocked, null, null);
    }

    public MatchResponse toMatchResponse(Match match, Long currentUserId, String guestToken, boolean opponentMoveLocked) {
        return toMatchResponse(match, currentUserId, guestToken, false, opponentMoveLocked, null, null);
    }

    public MatchResponse toMatchResponse(
            Match match,
            Long currentUserId,
            String guestToken,
            boolean opponentMoveLocked,
            MilestoneDto latestMilestoneOverride,
            OverSummaryDto completedOverOverride
    ) {
        return toMatchResponse(match, currentUserId, guestToken, false, opponentMoveLocked, latestMilestoneOverride, completedOverOverride);
    }

    public MatchResponse toMatchResponse(
            Match match,
            Long currentUserId,
            String guestToken,
            boolean myMoveLocked,
            boolean opponentMoveLocked,
            MilestoneDto latestMilestoneOverride,
            OverSummaryDto completedOverOverride
    ) {
        if (match == null) return null;

        List<MatchPlayerDto> playerDtos = match.getPlayers().stream()
                .map(this::toMatchPlayerDto)
                .toList();

        List<InningsDto> inningsDtos = match.getInnings().stream()
                .map(this::toInningsDto)
                .toList();

        String winnerName = null;
        if (match.getPlayers() != null) {
            winnerName = match.getPlayers().stream()
                    .filter(p -> p.getResult() == MatchResultType.WON)
                    .map(MatchPlayer::getPlayerName)
                    .findFirst()
                    .orElse(null);
        }
        if (winnerName == null && match.getWinner() != null) {
            winnerName = match.getWinner().getUsername();
        }
        if (winnerName == null && match.getStatus() == MatchStatus.COMPLETED && match.getResultSummary() != null) {
            if (match.getResultSummary().toLowerCase().contains("computer")) {
                winnerName = "Computer AI";
            }
        }

        String role = "SPECTATOR";
        int currentInnNum = match.getCurrentInnings() != null ? match.getCurrentInnings() : 1;
        Innings currentInnings = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == currentInnNum)
                .findFirst()
                .orElse(null);

        Integer targetRuns = null;
        Integer runsNeeded = null;
        Integer ballsRemaining = null;

        if (currentInnings != null) {
            targetRuns = currentInnings.getTargetRuns();
            if (targetRuns != null) {
                runsNeeded = Math.max(0, targetRuns - currentInnings.getTotalRuns());
            }
            if (match.getFormatType() == FormatType.OVERS && match.getOversLimit() != null) {
                int totalBalls = match.getOversLimit() * 6;
                ballsRemaining = Math.max(0, totalBalls - currentInnings.getBallsFaced());
            }

            if (currentUserId != null) {
                if (currentInnings.getBattingPlayer() != null &&
                        currentInnings.getBattingPlayer().getUser() != null &&
                        currentUserId.equals(currentInnings.getBattingPlayer().getUser().getId())) {
                    role = "BATTING";
                } else if (currentInnings.getBowlingPlayer() != null &&
                        currentInnings.getBowlingPlayer().getUser() != null &&
                        currentUserId.equals(currentInnings.getBowlingPlayer().getUser().getId())) {
                    role = "BOWLING";
                }
            } else if (guestToken != null && !guestToken.isBlank()) {
                if (currentInnings.getBattingPlayer() != null &&
                        guestToken.equals(currentInnings.getBattingPlayer().getGuestToken())) {
                    role = "BATTING";
                } else if (currentInnings.getBowlingPlayer() != null &&
                        guestToken.equals(currentInnings.getBowlingPlayer().getGuestToken())) {
                    role = "BOWLING";
                }
            } else {
                if (match.getPlayers().size() == 2 && match.getPlayers().stream().anyMatch(MatchPlayer::isComputer)) {
                    MatchPlayer human = match.getPlayers().stream().filter(p -> !p.isComputer()).findFirst().orElse(null);
                    if (human != null && currentInnings.getBattingPlayer() != null && human.getId().equals(currentInnings.getBattingPlayer().getId())) {
                        role = "BATTING";
                    } else if (human != null && currentInnings.getBowlingPlayer() != null && human.getId().equals(currentInnings.getBowlingPlayer().getId())) {
                        role = "BOWLING";
                    }
                }
            }
        }

        List<SmartNotificationDto> smartNotifications = matchEventEngine.computeSmartNotifications(match, currentInnings, role);
        OverSummaryDto completedOver = completedOverOverride != null
                ? completedOverOverride
                : matchEventEngine.computeCompletedOver(match, currentInnings);

        List<MilestoneDto> milestones = match.getId() != null
                ? milestoneEventRepository.findByMatchIdOrderByCreatedAtAsc(match.getId()).stream().map(this::toMilestoneDto).toList()
                : Collections.emptyList();

        List<MatchEventDto> events = match.getId() != null
                ? matchEventRepository.findTop40ByMatchIdOrderBySequenceNumberDesc(match.getId()).stream().map(this::toMatchEventDto).toList()
                : Collections.emptyList();

        long eventSequence = events.isEmpty() ? 0L : (events.get(0).sequenceNumber() != null ? events.get(0).sequenceNumber() : 0L);
        boolean canSubmit = match.getStatus() == MatchStatus.IN_PROGRESS;

        return new MatchResponse(
                match.getId(),
                match.getRoomCode(),
                match.getMatchMode(),
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getInningsCount(),
                match.getAiDifficulty(),
                match.isVoiceChatEnabled(),
                match.getStatus(),
                currentInnNum,
                winnerName,
                match.getResultSummary(),
                match.getCreatedAt(),
                match.getStartedAt(),
                match.getCompletedAt(),
                playerDtos,
                inningsDtos,
                role,
                canSubmit,
                myMoveLocked,
                opponentMoveLocked,
                targetRuns,
                runsNeeded,
                ballsRemaining,
                match.getTossWinnerPlayerId(),
                match.getTossDecision(),
                eventSequence,
                smartNotifications,
                completedOver,
                milestones,
                latestMilestoneOverride,
                events
        );
    }

    public ScorecardResponse toScorecardResponse(Match match) {
        if (match == null) return null;

        List<MatchPlayerDto> playerDtos = match.getPlayers().stream()
                .map(this::toMatchPlayerDto)
                .toList();

        List<InningsDto> inningsDtos = match.getInnings().stream()
                .map(this::toInningsDto)
                .toList();

        String winnerName = null;
        if (match.getPlayers() != null) {
            winnerName = match.getPlayers().stream()
                    .filter(p -> p.getResult() == MatchResultType.WON)
                    .map(MatchPlayer::getPlayerName)
                    .findFirst()
                    .orElse(null);
        }
        if (winnerName == null && match.getWinner() != null) {
            winnerName = match.getWinner().getUsername();
        }
        if (winnerName == null && match.getStatus() == MatchStatus.COMPLETED && match.getResultSummary() != null) {
            if (match.getResultSummary().toLowerCase().contains("computer")) {
                winnerName = "Computer AI";
            }
        }

        List<MilestoneDto> milestones = match.getId() != null
                ? milestoneEventRepository.findByMatchIdOrderByCreatedAtAsc(match.getId()).stream().map(this::toMilestoneDto).toList()
                : Collections.emptyList();

        return new ScorecardResponse(
                match.getId(),
                match.getRoomCode(),
                match.getMatchMode(),
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getInningsCount(),
                match.getAiDifficulty(),
                match.getStatus(),
                winnerName,
                match.getResultSummary(),
                matchEventEngine.computeVictoryType(match),
                match.getStartedAt(),
                match.getCompletedAt(),
                playerDtos,
                inningsDtos,
                milestones
        );
    }
}
