package com.handcricket.arena.repository;

import com.handcricket.arena.entity.InvitationStatus;
import com.handcricket.arena.entity.MatchInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MatchInvitationRepository extends JpaRepository<MatchInvitation, Long> {
    List<MatchInvitation> findByReceiverIdAndStatusOrderByCreatedAtDesc(Long receiverId, InvitationStatus status);
    boolean existsByMatchIdAndReceiverIdAndStatus(Long matchId, Long receiverId, InvitationStatus status);
}
