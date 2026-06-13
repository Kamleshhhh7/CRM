package com.crm.customfield;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Entity
@Table(name = "custom_field")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomField {
    public enum FieldType { TEXT, NUMBER, FORMULA }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String module;

    @NotBlank
    @Column(nullable = false)
    private String label;

    @Column(nullable = false)
    private String fieldKey;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "field_type", nullable = false)
    private FieldType fieldType = FieldType.TEXT;

    @Column(length = 2000)
    private String formula;

    @Builder.Default
    private Integer position = 0;
}
