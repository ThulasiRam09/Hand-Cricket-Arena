package com.handcricket.arena.repository;

import com.handcricket.arena.entity.Match;
import com.handcricket.arena.game.MatchStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MatchRepository extends JpaRepository<Match, Long> {

    Optional<Match> findByRoomCode(String roomCode);

    @Query("SELECT DISTINCT m FROM Match m LEFT JOIN FETCH m.players p LEFT JOIN FETCH p.user WHERE UPPER(m.roomCode) = UPPER(:roomCode)")
    Optional<Match> findByRoomCodeWithPlayers(@Param("roomCode") String roomCode);

    List<Match> findByStatus(MatchStatus status);

    @Query("SELECT DISTINCT m FROM Match m JOIN m.players p WHERE p.user.id = :userId ORDER BY m.createdAt DESC")
    Page<Match> findByUserId(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT DISTINCT m FROM Match m JOIN m.players p WHERE p.user.id = :userId ORDER BY m.createdAt DESC")
    List<Match> findTop10ByUserId(@Param("userId") Long userId);
}
