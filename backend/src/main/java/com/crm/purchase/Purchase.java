package com.crm.purchase;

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
@Table(name = "purchase")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Purchase {
    public enum Status { RECEIVED, PENDING, CANCELLED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_name")
    private String supplierName;

    @Column(name = "purchase_date")
    private LocalDate purchaseDate = LocalDate.now();

    private BigDecimal total = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    private Status status = Status.RECEIVED;

    private String notes;

    @Builder.Default
    @Column(name = "payment_mode")
    private String paymentMode = "CASH";

    @OneToMany(mappedBy = "purchase", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @Builder.Default
    private List<PurchaseItem> items = new ArrayList<>();

    @Convert(converter = StringMapConverter.class)
    @Column(name = "extra", columnDefinition = "CLOB")
    @Builder.Default
    private Map<String, String> extra = new HashMap<>();
}
