package com.crm.customer;

import com.crm.common.StringMapConverter;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "customer")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Customer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String name;
    private String email;
    private String phone;
    private String address;

    @Builder.Default
    @Column(name = "credit_balance")
    private BigDecimal creditBalance = BigDecimal.ZERO;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @Convert(converter = StringMapConverter.class)
    @Column(name = "extra", columnDefinition = "CLOB")
    @Builder.Default
    private Map<String, String> extra = new HashMap<>();
}
