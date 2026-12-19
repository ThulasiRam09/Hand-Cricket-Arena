package com.handcricket.arena.mapper;

import com.handcricket.arena.dto.*;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.game.CricketNotationHelper;
import com.handcricket.arena.game.FormatType;
import com.handcricket.arena.game.MatchResultType;
import com.handcricket.arena.game.MatchStatus;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class MatchMapper {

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
        return new MatchPlayerDto(
                mp.getId(),
                userId,
                mp.getPlayerName(),
                mp.isComputer(),
                mp.getBattingOrder() != null ? mp.getBattingOrder() : 1,
                mp.getFinalScore(),
                mp.getWicketsLost(),
                mp.getBallsFaced(),
                mp.isReady(),
                mp.getResult()
        );
    }

    public MatchResponse toMatchResponse(Match match, Long currentUserId, boolean opponentMoveLocked) {
        return toMatchResponse(match, currentUserId, null, opponentMoveLocked);
    }

    public MatchResponse toMatchResponse(Match match, Long currentUserId, String guestToken, boolean opponentMoveLocked) {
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

        // Determine user role in current innings
        String role = "SPECTATOR";
        Innings currentInnings = match.getInnings().stream()
                .filter(i -> i.getInningsNumber() == (match.getCurrentInnings() != null ? match.getCurrentInnings() : 1))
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
                // Single-player computer mode without login (guest)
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

        boolean canSubmit = match.getStatus() == MatchStatus.IN_PROGRESS;

        return new MatchResponse(
                match.getId(),
                match.getRoomCode(),
                match.getMatchMode(),
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getStatus(),
                match.getCurrentInnings() != null ? match.getCurrentInnings() : 1,
                winnerName,
                match.getResultSummary(),
                match.getCreatedAt(),
                match.getStartedAt(),
                match.getCompletedAt(),
                playerDtos,
                inningsDtos,
                role,
                canSubmit,
                opponentMoveLocked,
                targetRuns,
                runsNeeded,
                ballsRemaining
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

        return new ScorecardResponse(
                match.getId(),
                match.getRoomCode(),
                match.getMatchMode(),
                match.getFormatType(),
                match.getOversLimit(),
                match.getWicketsLimit(),
                match.getStatus(),
                winnerName,
                match.getResultSummary(),
                match.getStartedAt(),
                match.getCompletedAt(),
                playerDtos,
                inningsDtos
        );
    }
}
