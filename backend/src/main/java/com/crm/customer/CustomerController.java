package com.crm.customer;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerRepository repo;
    private final AuditService audit;

    @GetMapping
    public List<Customer> list() { return repo.findAll(); }

    @GetMapping("/{id}")
    public Customer get(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Customer " + id));
    }

    @PostMapping
    public Customer create(@Valid @RequestBody Customer c) {
        c.setId(null);
        Customer saved = repo.save(c);
        audit.log(AuditLog.Action.CREATE, "Customer", saved.getId(), "Created customer " + saved.getName());
        return saved;
    }

    @PutMapping("/{id}")
    public Customer update(@PathVariable Long id, @Valid @RequestBody Customer body) {
        Customer c = get(id);
        c.setName(body.getName());
        c.setEmail(body.getEmail());
        c.setPhone(body.getPhone());
        c.setAddress(body.getAddress());
        c.setCreditBalance(body.getCreditBalance() == null ? java.math.BigDecimal.ZERO : body.getCreditBalance());
        c.setExtra(body.getExtra() == null ? new java.util.HashMap<>() : body.getExtra());
        Customer saved = repo.save(c);
        audit.log(AuditLog.Action.UPDATE, "Customer", saved.getId(), "Updated customer " + saved.getName());
        return saved;
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        Customer c = repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Customer " + id));
        repo.deleteById(id);
        audit.log(AuditLog.Action.DELETE, "Customer", id, "Deleted customer " + c.getName());
    }
}
