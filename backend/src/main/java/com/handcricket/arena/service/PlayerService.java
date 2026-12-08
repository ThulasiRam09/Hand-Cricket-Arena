package com.handcricket.arena.service;

import com.handcricket.arena.dto.LeaderboardDto;
import com.handcricket.arena.dto.MatchSummaryDto;
import com.handcricket.arena.dto.UserProfileDto;
import com.handcricket.arena.entity.*;
import com.handcricket.arena.exception.ResourceNotFoundException;
import com.handcricket.arena.game.CricketNotationHelper;
import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class PlayerService {

    private final UserRepository userRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final MatchRepository matchRepository;

    public PlayerService(
            UserRepository userRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            MatchRepository matchRepository
    ) {
        this.userRepository = userRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.matchRepository = matchRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileDto getUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        PlayerStatistics stats = playerStatisticsRepository.findByUserId(userId)
                .orElseGet(() -> new PlayerStatistics(user));

        return new UserProfileDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getCreatedAt(),
                stats.getMatchesPlayed(),
                stats.getMatchesWon(),
                stats.getMatchesLost(),
                stats.getMatchesTied(),
                stats.getWinPercentage(),
                stats.getHighestScore(),
                stats.getTotalRuns(),
                stats.getBallsFaced(),
                stats.getStrikeRate(),
                stats.getFifties(),
                stats.getCenturies(),
                stats.getDaddyHundreds(),
                stats.getDoubleCenturies(),
                stats.getDucks(),
                true // Multi-device synced for registered users
        );
    }

    @Transactional(readOnly = true)
    public List<LeaderboardDto> getLeaderboard(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "matchesWon", "totalRuns"));
        Page<PlayerStatistics> statsPage = playerStatisticsRepository.findLeaderboardPage(pageable);

        List<LeaderboardDto> dtos = new ArrayList<>();
        int rank = page * size + 1;
        for (PlayerStatistics stat : statsPage.getContent()) {
            dtos.add(new LeaderboardDto(
                    rank++,
                    stat.getUser().getId(),
                    stat.getUser().getUsername(),
                    stat.getMatchesPlayed(),
                    stat.getMatchesWon(),
                    stat.getMatchesLost(),
                    stat.getMatchesTied(),
                    stat.getWinPercentage(),
                    stat.getHighestScore(),
                    stat.getTotalRuns()
            ));
        }
        return dtos;
    }

    @Transactional(readOnly = true)
    public List<MatchSummaryDto> getUserMatches(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Match> matches = matchRepository.findByUserId(userId, pageable);

        return matches.getContent().stream().map(m -> {
            MatchPlayer userPlayer = m.getPlayers().stream()
                    .filter(p -> p.getUser() != null && userId.equals(p.getUser().getId()))
                    .findFirst().orElse(null);

            MatchPlayer opponentPlayer = m.getPlayers().stream()
                    .filter(p -> p.getUser() == null || !userId.equals(p.getUser().getId()))
                    .findFirst().orElse(null);

            String oppName = opponentPlayer != null ? opponentPlayer.getPlayerName() : "Unknown Opponent";
            int userScore = userPlayer != null ? userPlayer.getFinalScore() : 0;
            int userWickets = userPlayer != null ? userPlayer.getWicketsLost() : 0;
            String userOvers = userPlayer != null ? CricketNotationHelper.toOversNotation(userPlayer.getBallsFaced()) : "0.0";

            int oppScore = opponentPlayer != null ? opponentPlayer.getFinalScore() : 0;
            int oppWickets = opponentPlayer != null ? opponentPlayer.getWicketsLost() : 0;
            String oppOvers = opponentPlayer != null ? CricketNotationHelper.toOversNotation(opponentPlayer.getBallsFaced()) : "0.0";

            return new MatchSummaryDto(
                    m.getId(),
                    m.getRoomCode(),
                    m.getMatchMode(),
                    m.getFormatType(),
                    m.getOversLimit(),
                    m.getWicketsLimit(),
                    m.getStatus(),
                    oppName,
                    userScore,
                    userWickets,
                    userOvers,
                    oppScore,
                    oppWickets,
                    oppOvers,
                    userPlayer != null ? userPlayer.getResult() : null,
                    m.getResultSummary(),
                    m.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public UserProfileDto updateUsername(Long userId, String newUsername) {
        if (newUsername == null || newUsername.trim().length() < 2) {
            throw new IllegalArgumentException("Username must be at least 2 characters long");
        }
        if (newUsername.trim().length() > 25) {
            throw new IllegalArgumentException("Username cannot exceed 25 characters");
        }
        String cleanName = newUsername.trim();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        if (!user.getUsername().equalsIgnoreCase(cleanName) &&
                (userRepository.existsByUsernameIgnoreCase(cleanName) || userRepository.existsByUsername(cleanName))) {
            throw new IllegalArgumentException("Username '" + cleanName + "' already exists in database. Please choose another username.");
        }

        user.setUsername(cleanName);
        userRepository.save(user);

        return getUserProfile(userId);
    }
}
