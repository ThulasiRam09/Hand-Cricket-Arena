package com.handcricket.arena.repository;

import com.handcricket.arena.entity.Delivery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DeliveryRepository extends JpaRepository<Delivery, Long> {
    List<Delivery> findByInningsIdOrderByDeliveryNumberAsc(Long inningsId);
}
