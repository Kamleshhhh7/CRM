package com.crm.customer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    @Query("select coalesce(sum(c.creditBalance), 0) from Customer c")
    BigDecimal sumCreditBalance();
}
