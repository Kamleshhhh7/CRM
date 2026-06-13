package com.crm.task;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "task_item", indexes = {
        @Index(name = "idx_task_customer", columnList = "customer_id"),
        @Index(name = "idx_task_status_due", columnList = "status,due_date")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TaskItem {

    public enum Type { CALL, PAYMENT_FOLLOWUP, MEETING, EMAIL, OTHER }
    public enum Status { PENDING, COMPLETED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id")
    private Long customerId;

    @NotBlank
    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    @Builder.Default
    private Type type = Type.CALL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    @Builder.Default
    private Status status = Status.PENDING;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(length = 1000)
    private String notes;

    @Column(name = "assigned_to")
    private String assignedTo;

    @Builder.Default
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "completed_at")
    private Instant completedAt;
}
