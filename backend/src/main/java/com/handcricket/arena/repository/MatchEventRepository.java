package com.handcricket.arena.repository;

import com.handcricket.arena.entity.MatchEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MatchEventRepository extends JpaRepository<MatchEvent, Long> {
    List<MatchEvent> findTop40ByMatchIdOrderBySequenceNumberDesc(Long matchId);
    List<MatchEvent> findByMatchIdOrderBySequenceNumberAsc(Long matchId);
    long countByMatchId(Long matchId);
}
