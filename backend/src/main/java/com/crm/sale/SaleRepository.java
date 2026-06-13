package com.crm.sale;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface SaleRepository extends JpaRepository<Sale, Long> {

    @Query("select coalesce(sum(s.total), 0) from Sale s where s.saleDate = :day and s.status <> com.crm.sale.Sale$Status.CANCELLED")
    BigDecimal sumTotalOn(@Param("day") LocalDate day);

    @Query("select coalesce(sum(s.profit), 0) from Sale s where s.saleDate = :day and s.status <> com.crm.sale.Sale$Status.CANCELLED")
    BigDecimal sumProfitOn(@Param("day") LocalDate day);

    @Query("select count(s) from Sale s where s.saleDate = :day and s.status <> com.crm.sale.Sale$Status.CANCELLED")
    long countOn(@Param("day") LocalDate day);
}
