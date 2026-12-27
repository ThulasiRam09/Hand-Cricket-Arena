package com.handcricket.arena.repository;

import com.handcricket.arena.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop100ByRoomCodeOrderByCreatedAtAsc(String roomCode);
}
