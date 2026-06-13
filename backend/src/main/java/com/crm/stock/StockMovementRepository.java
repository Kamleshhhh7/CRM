package com.crm.stock;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findByProductIdOrderByCreatedAtDescIdDesc(Long productId);
    List<StockMovement> findTop200ByOrderByCreatedAtDescIdDesc();
}
