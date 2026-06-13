package com.crm.returns;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SaleReturnRepository extends JpaRepository<SaleReturn, Long> {
    List<SaleReturn> findAll(Sort sort);
    List<SaleReturn> findBySaleIdOrderByIdDesc(Long saleId);
}
