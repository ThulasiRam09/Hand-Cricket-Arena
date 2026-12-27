package com.handcricket.arena.repository;

import com.handcricket.arena.entity.PlayerAIProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PlayerAIProfileRepository extends JpaRepository<PlayerAIProfile, Long> {
    Optional<PlayerAIProfile> findByUserId(Long userId);
}
