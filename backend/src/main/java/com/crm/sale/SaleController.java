package com.crm.sale;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import com.crm.customer.Customer;
import com.crm.customer.CustomerRepository;
import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.stock.StockMovement;
import com.crm.stock.StockMovementRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/sales")
@RequiredArgsConstructor
public class SaleController {

    private final SaleRepository saleRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final LedgerRepository ledgerRepo;
    private final StockMovementRepository movementRepo;
    private final AuditService audit;

    @GetMapping
    public List<Sale> list() {
        return saleRepo.findAll(Sort.by(Sort.Direction.DESC, "saleDate", "id"));
    }

    @GetMapping("/{id}")
    public Sale get(@PathVariable Long id) {
        return saleRepo.findById(id).orElseThrow(() -> new EntityNotFoundException("Sale " + id));
    }

    @PostMapping
    @Transactional
    public Sale create(@RequestBody Sale sale) {
        applyNewSale(sale);
        Sale saved = saleRepo.save(sale);
        audit.log(AuditLog.Action.CREATE, "Sale", saved.getId(),
                "Created sale #" + saved.getId() + " total=" + saved.getTotal());
        return saved;
    }

    @PutMapping("/{id}")
    @Transactional
    public Sale update(@PathVariable Long id, @RequestBody Sale body) {
        Sale existing = get(id);
        reverseSale(existing);
        saleRepo.delete(existing);
        saleRepo.flush();

        body.setId(null);
        applyNewSale(body);
        Sale saved = saleRepo.save(body);
        audit.log(AuditLog.Action.UPDATE, "Sale", saved.getId(),
                "Updated sale (was #" + id + ") total=" + saved.getTotal());
        return saved;
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void delete(@PathVariable Long id) {
        Sale existing = get(id);
        reverseSale(existing);
        saleRepo.delete(existing);
        audit.log(AuditLog.Action.DELETE, "Sale", id,
                "Deleted sale #" + id + " total=" + existing.getTotal());
    }

    private void applyNewSale(Sale sale) {
        if (sale.getItems() == null || sale.getItems().isEmpty()) {
            throw new IllegalArgumentException("Sale must have at least one item");
        }

        BigDecimal total = BigDecimal.ZERO;
        BigDecimal profit = BigDecimal.ZERO;

        for (SaleItem item : sale.getItems()) {
            Product p = productRepo.findById(item.getProductId())
                    .orElseThrow(() -> new EntityNotFoundException("Product " + item.getProductId()));
            if (p.getStock() < item.getQuantity()) {
                throw new IllegalArgumentException("Insufficient stock for " + p.getName());
            }
            BigDecimal unit = item.getUnitPrice() != null ? item.getUnitPrice() : p.getUnitPrice();
            BigDecimal cost = p.getCostPrice();
            BigDecimal qty = BigDecimal.valueOf(item.getQuantity());
            BigDecimal lineTotal = unit.multiply(qty);

            item.setUnitPrice(unit);
            item.setCostPrice(cost);
            item.setLineTotal(lineTotal);
            item.setSale(sale);

            total = total.add(lineTotal);
            profit = profit.add(unit.subtract(cost).multiply(qty));

            p.setStock(p.getStock() - item.getQuantity());
            productRepo.save(p);

            movementRepo.save(StockMovement.builder()
                    .productId(p.getId())
                    .type(StockMovement.MovementType.SALE)
                    .quantity(-item.getQuantity())
                    .balanceAfter(p.getStock())
                    .refType("SALE")
                    .note("Sold " + item.getQuantity() + " × " + p.getName())
                    .build());
        }

        sale.setTotal(total);
        sale.setProfit(profit);
        if (sale.getStatus() == null) sale.setStatus(Sale.Status.PAID);

        Sale saved = saleRepo.save(sale);

        if (saved.getStatus() == Sale.Status.CREDIT && sale.getCustomerId() != null) {
            Customer c = customerRepo.findById(sale.getCustomerId()).orElse(null);
            if (c != null) {
                BigDecimal newBalance = c.getCreditBalance().add(total);
                c.setCreditBalance(newBalance);
                customerRepo.save(c);
            }
        }

        if (saved.getStatus() == Sale.Status.PAID) {
            ledgerRepo.save(LedgerEntry.builder()
                    .entryDate(saved.getSaleDate())
                    .type(LedgerEntry.Type.INCOME)
                    .category("Sales")
                    .amount(total)
                    .refType("SALE")
                    .refId(saved.getId())
                    .note("Sale #" + saved.getId())
                    .build());
        }
    }

    private void reverseSale(Sale sale) {
        for (SaleItem item : sale.getItems()) {
            Product p = productRepo.findById(item.getProductId()).orElse(null);
            if (p != null) {
                p.setStock(p.getStock() + item.getQuantity());
                productRepo.save(p);

                movementRepo.save(StockMovement.builder()
                        .productId(p.getId())
                        .type(StockMovement.MovementType.SALE_REVERSAL)
                        .quantity(item.getQuantity())
                        .balanceAfter(p.getStock())
                        .refType("SALE")
                        .refId(sale.getId())
                        .note("Sale #" + sale.getId() + " deleted / edited")
                        .build());
            }
        }

        if (sale.getStatus() == Sale.Status.CREDIT && sale.getCustomerId() != null) {
            Customer c = customerRepo.findById(sale.getCustomerId()).orElse(null);
            if (c != null) {
                BigDecimal newBal = c.getCreditBalance().subtract(sale.getTotal());
                c.setCreditBalance(newBal.signum() < 0 ? BigDecimal.ZERO : newBal);
                customerRepo.save(c);
            }
        }

        ledgerRepo.findAll().stream()
                .filter(e -> "SALE".equals(e.getRefType()) && sale.getId().equals(e.getRefId()))
                .forEach(ledgerRepo::delete);
    }
}
