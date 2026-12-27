package com.handcricket.arena.repository;

import com.handcricket.arena.entity.EmailDeliveryEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EmailDeliveryEventRepository extends JpaRepository<EmailDeliveryEvent, Long> {
    List<EmailDeliveryEvent> findByRecipientEmailOrderByCreatedAtDesc(String recipientEmail);
}
