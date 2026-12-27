package com.handcricket.arena.repository;

import com.handcricket.arena.entity.MilestoneEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MilestoneEventRepository extends JpaRepository<MilestoneEvent, Long> {
    List<MilestoneEvent> findByMatchIdOrderByCreatedAtAsc(Long matchId);
    boolean existsByMatchIdAndInningsNumberAndMatchPlayerIdAndMilestoneRuns(
            Long matchId, int inningsNumber, Long matchPlayerId, int milestoneRuns
    );
}
