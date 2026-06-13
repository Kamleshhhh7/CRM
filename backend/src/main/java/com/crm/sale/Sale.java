package com.crm.sale;

import com.crm.common.StringMapConverter;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "sale")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Sale {
    public enum Status { PAID, CREDIT, CANCELLED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id")
    private Long customerId;

    @Column(name = "sale_date")
    private LocalDate saleDate = LocalDate.now();

    private BigDecimal total = BigDecimal.ZERO;
    private BigDecimal profit = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    private Status status = Status.PAID;

    private String notes;

    @OneToMany(mappedBy = "sale", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @Builder.Default
    private List<SaleItem> items = new ArrayList<>();

    @Convert(converter = StringMapConverter.class)
    @Column(name = "extra", columnDefinition = "CLOB")
    @Builder.Default
    private Map<String, String> extra = new HashMap<>();
}
