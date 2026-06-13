package com.crm.product;

import com.crm.common.StringMapConverter;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "product")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank @Column(unique = true)
    private String sku;

    @NotBlank
    private String name;
    private String category;

    @PositiveOrZero
    @Column(name = "unit_price")
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @PositiveOrZero
    @Column(name = "cost_price")
    private BigDecimal costPrice = BigDecimal.ZERO;

    @PositiveOrZero
    private Integer stock = 0;

    @Column(name = "reorder_level")
    private Integer reorderLevel = 5;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @Convert(converter = StringMapConverter.class)
    @Column(name = "extra", columnDefinition = "CLOB")
    @Builder.Default
    private Map<String, String> extra = new HashMap<>();
}
