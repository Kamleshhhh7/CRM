package com.crm.customer;

import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/customers/{id}")
@RequiredArgsConstructor
public class CustomerLedgerController {

    private final CustomerRepository customers;
    private final CustomerPaymentRepository payments;
    private final SaleRepository sales;
    private final LedgerRepository ledger;

    @Data
    public static class PaymentRequest {
        @Positive private BigDecimal amount;
        private LocalDate paymentDate;
        private String method;
        private String note;
    }

    @GetMapping("/ledger")
    public List<Map<String, Object>> ledger(@PathVariable Long id) {
        Customer c = customers.findById(id).orElseThrow(() -> new EntityNotFoundException("Customer " + id));

        List<Map<String, Object>> rows = new ArrayList<>();

        for (Sale s : sales.findAll()) {
            if (s.getStatus() == Sale.Status.CREDIT && id.equals(s.getCustomerId())) {
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("id", "sale-" + s.getId());
                r.put("date", s.getSaleDate());
                r.put("type", "BORROW");
                r.put("amount", s.getTotal());
                r.put("note", "Sale #" + s.getId());
                rows.add(r);
            }
        }

        for (CustomerPayment p : payments.findByCustomerIdOrderByPaymentDateDescIdDesc(id)) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", "pay-" + p.getId());
            r.put("date", p.getPaymentDate());
            r.put("type", "RETURN");
            r.put("amount", p.getAmount());
            r.put("note", p.getNote() == null ? "Payment" : p.getNote());
            r.put("method", p.getMethod());
            rows.add(r);
        }

        rows.sort((a, b) -> ((LocalDate) b.get("date")).compareTo((LocalDate) a.get("date")));

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("customerId", c.getId());
        return rows;
    }

    @PostMapping("/payments")
    @Transactional
    public CustomerPayment addPayment(@PathVariable Long id, @Valid @RequestBody PaymentRequest req) {
        Customer c = customers.findById(id).orElseThrow(() -> new EntityNotFoundException("Customer " + id));
        if (req.getAmount() == null || req.getAmount().signum() <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }

        CustomerPayment p = CustomerPayment.builder()
                .customerId(id)
                .paymentDate(req.getPaymentDate() == null ? LocalDate.now() : req.getPaymentDate())
                .amount(req.getAmount())
                .method(req.getMethod())
                .note(req.getNote())
                .build();
        CustomerPayment saved = payments.save(p);

        BigDecimal newBal = c.getCreditBalance().subtract(req.getAmount());
        c.setCreditBalance(newBal.signum() < 0 ? BigDecimal.ZERO : newBal);
        customers.save(c);

        ledger.save(LedgerEntry.builder()
                .entryDate(saved.getPaymentDate())
                .type(LedgerEntry.Type.INCOME)
                .category("Customer payment")
                .amount(saved.getAmount())
                .refType("CUSTOMER_PAYMENT")
                .refId(saved.getId())
                .note("Payment from " + c.getName())
                .build());

        return saved;
    }
}
