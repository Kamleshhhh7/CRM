package com.crm.customer;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "customer_payment")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerPayment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Builder.Default
    @Column(name = "payment_date")
    private LocalDate paymentDate = LocalDate.now();

    @Column(nullable = false)
    private BigDecimal amount;

    private String method;
    private String note;
}
