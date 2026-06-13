package com.crm.settings;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Settings {
    @Id
    @Builder.Default
    private Long id = 1L;

    @Builder.Default
    @Column(name = "company_name")
    private String companyName = "CRM Suite";

    @Builder.Default
    @Column(name = "currency_code")
    private String currencyCode = "INR";

    @Builder.Default
    @Column(name = "currency_symbol")
    private String currencySymbol = "₹";

    @Builder.Default
    @Column(name = "default_reorder_level")
    private Integer defaultReorderLevel = 5;

    @Builder.Default
    @Column(name = "tax_rate")
    private Double taxRate = 0.0;

    @Builder.Default
    @Column(name = "address")
    private String address = "";

    @Builder.Default
    @Column(name = "contact_email")
    private String contactEmail = "";
}
