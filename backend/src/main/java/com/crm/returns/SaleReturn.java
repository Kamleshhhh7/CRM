package com.crm.returns;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "sale_return", indexes = {
        @Index(name = "idx_return_sale", columnList = "sale_id"),
        @Index(name = "idx_return_product", columnList = "product_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SaleReturn {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sale_id", nullable = false)
    private Long saleId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "refund_amount", nullable = false)
    private BigDecimal refundAmount = BigDecimal.ZERO;

    @Column(name = "cost_impact")
    private BigDecimal costImpact = BigDecimal.ZERO;

    @Column(length = 500)
    private String reason;

    @Builder.Default
    @Column(name = "return_date", nullable = false)
    private LocalDate returnDate = LocalDate.now();
}
