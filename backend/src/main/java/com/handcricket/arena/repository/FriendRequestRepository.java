package com.handcricket.arena.repository;

import com.handcricket.arena.entity.FriendRequest;
import com.handcricket.arena.entity.FriendRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {
    List<FriendRequest> findByReceiverIdAndStatusOrderByCreatedAtDesc(Long receiverId, FriendRequestStatus status);
    List<FriendRequest> findBySenderIdAndStatusOrderByCreatedAtDesc(Long senderId, FriendRequestStatus status);

    @Query("SELECT fr FROM FriendRequest fr WHERE fr.status = 'PENDING' AND " +
           "((fr.sender.id = :u1 AND fr.receiver.id = :u2) OR (fr.sender.id = :u2 AND fr.receiver.id = :u1))")
    Optional<FriendRequest> findPendingBetween(@Param("u1") Long userId1, @Param("u2") Long userId2);
}
