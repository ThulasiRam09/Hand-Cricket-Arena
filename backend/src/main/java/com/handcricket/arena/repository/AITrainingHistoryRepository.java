package com.handcricket.arena.repository;

import com.handcricket.arena.entity.AITrainingHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AITrainingHistoryRepository extends JpaRepository<AITrainingHistory, Long> {
    List<AITrainingHistory> findTop200ByUserIdOrderByCreatedAtDesc(Long userId);
    List<AITrainingHistory> findByMatchIdOrderByInningsNumberAscDeliveryNumberAsc(Long matchId);
    long countByUserId(Long userId);
    long countByUserIdAndPredictionCorrectTrue(Long userId);
}
