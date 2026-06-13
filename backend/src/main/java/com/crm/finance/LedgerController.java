package com.crm.finance;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/finance")
@RequiredArgsConstructor
public class LedgerController {

    private final LedgerRepository repo;
    private final AuditService audit;

    @Data
    public static class ExpenseRequest {
        @Positive private BigDecimal amount;
        @NotBlank private String category;
        private LocalDate entryDate;
        private String note;
    }

    @GetMapping("/ledger")
    public List<LedgerEntry> ledger() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "entryDate", "id"));
    }

    @PostMapping("/expenses")
    public LedgerEntry addExpense(@Valid @RequestBody ExpenseRequest req) {
        LedgerEntry saved = repo.save(LedgerEntry.builder()
                .entryDate(req.getEntryDate() == null ? LocalDate.now() : req.getEntryDate())
                .type(LedgerEntry.Type.EXPENSE)
                .category(req.getCategory())
                .amount(req.getAmount())
                .refType("MANUAL")
                .note(req.getNote())
                .build());
        audit.log(AuditLog.Action.CREATE, "LedgerEntry", saved.getId(),
                "Expense " + saved.getCategory() + " " + saved.getAmount());
        return saved;
    }

    @PostMapping("/income")
    public LedgerEntry addIncome(@Valid @RequestBody ExpenseRequest req) {
        LedgerEntry saved = repo.save(LedgerEntry.builder()
                .entryDate(req.getEntryDate() == null ? LocalDate.now() : req.getEntryDate())
                .type(LedgerEntry.Type.INCOME)
                .category(req.getCategory())
                .amount(req.getAmount())
                .refType("MANUAL")
                .note(req.getNote())
                .build());
        audit.log(AuditLog.Action.CREATE, "LedgerEntry", saved.getId(),
                "Income " + saved.getCategory() + " " + saved.getAmount());
        return saved;
    }

    @DeleteMapping("/ledger/{id}")
    public Map<String, Object> delete(@PathVariable Long id) {
        LedgerEntry e = repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Entry " + id));
        if (!"MANUAL".equals(e.getRefType())) {
            throw new IllegalArgumentException("Only manual entries can be deleted directly");
        }
        repo.delete(e);
        audit.log(AuditLog.Action.DELETE, "LedgerEntry", id,
                "Removed " + e.getType() + " " + e.getCategory() + " " + e.getAmount());
        return Map.of("deleted", id);
    }
}
