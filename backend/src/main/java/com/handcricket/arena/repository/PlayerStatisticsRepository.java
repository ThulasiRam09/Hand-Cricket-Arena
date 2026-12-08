package com.handcricket.arena.repository;

import com.handcricket.arena.entity.PlayerStatistics;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlayerStatisticsRepository extends JpaRepository<PlayerStatistics, Long> {

    Optional<PlayerStatistics> findByUserId(Long userId);

    @Query("SELECT ps FROM PlayerStatistics ps JOIN ps.user u ORDER BY ps.matchesWon DESC, ps.totalRuns DESC")
    List<PlayerStatistics> findTop50Leaderboard();

    @Query("SELECT ps FROM PlayerStatistics ps JOIN ps.user u ORDER BY ps.matchesWon DESC, ps.totalRuns DESC")
    Page<PlayerStatistics> findLeaderboardPage(Pageable pageable);
}
