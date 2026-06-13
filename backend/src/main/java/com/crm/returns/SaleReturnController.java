package com.crm.returns;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import com.crm.customer.Customer;
import com.crm.customer.CustomerRepository;
import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleItem;
import com.crm.sale.SaleRepository;
import com.crm.stock.StockMovement;
import com.crm.stock.StockMovementRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/returns")
@RequiredArgsConstructor
public class SaleReturnController {

    private final SaleReturnRepository repo;
    private final SaleRepository saleRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final LedgerRepository ledgerRepo;
    private final StockMovementRepository movementRepo;
    private final AuditService audit;

    @Data
    public static class ReturnRequest {
        @NotNull private Long saleId;
        @NotNull private Long productId;
        @Positive private Integer quantity;
        private BigDecimal refundAmount;
        private String reason;
    }

    @GetMapping
    public List<SaleReturn> list() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "returnDate", "id"));
    }

    @GetMapping("/sale/{saleId}")
    public List<SaleReturn> bySale(@PathVariable Long saleId) {
        return repo.findBySaleIdOrderByIdDesc(saleId);
    }

    @PostMapping
    @Transactional
    public SaleReturn create(@Valid @RequestBody ReturnRequest req) {
        Sale sale = saleRepo.findById(req.getSaleId())
                .orElseThrow(() -> new EntityNotFoundException("Sale " + req.getSaleId()));
        if (sale.getStatus() == Sale.Status.CANCELLED) {
            throw new IllegalArgumentException("Cannot return items from a cancelled sale");
        }

        SaleItem line = sale.getItems().stream()
                .filter(it -> req.getProductId().equals(it.getProductId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Product not part of sale " + sale.getId()));

        int alreadyReturned = repo.findBySaleIdOrderByIdDesc(sale.getId()).stream()
                .filter(r -> req.getProductId().equals(r.getProductId()))
                .mapToInt(SaleReturn::getQuantity)
                .sum();
        int remaining = line.getQuantity() - alreadyReturned;
        if (req.getQuantity() > remaining) {
            throw new IllegalArgumentException("Cannot return " + req.getQuantity()
                    + " units — only " + remaining + " remaining on the sale");
        }

        Product product = productRepo.findById(req.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product " + req.getProductId()));

        BigDecimal qty = BigDecimal.valueOf(req.getQuantity());
        BigDecimal defaultRefund = line.getUnitPrice().multiply(qty);
        BigDecimal refund = req.getRefundAmount() == null ? defaultRefund : req.getRefundAmount();
        if (refund.signum() < 0) throw new IllegalArgumentException("Refund amount must be >= 0");
        if (refund.compareTo(defaultRefund) > 0) {
            throw new IllegalArgumentException("Refund cannot exceed original line total " + defaultRefund);
        }

        BigDecimal costImpact = line.getCostPrice().multiply(qty);

        product.setStock(product.getStock() + req.getQuantity());
        productRepo.save(product);

        movementRepo.save(StockMovement.builder()
                .productId(product.getId())
                .type(StockMovement.MovementType.RETURN)
                .quantity(req.getQuantity())
                .balanceAfter(product.getStock())
                .refType("RETURN")
                .refId(sale.getId())
                .note("Return from sale #" + sale.getId() + (req.getReason() == null ? "" : " — " + req.getReason()))
                .build());

        SaleReturn saved = repo.save(SaleReturn.builder()
                .saleId(sale.getId())
                .productId(product.getId())
                .quantity(req.getQuantity())
                .refundAmount(refund)
                .costImpact(costImpact)
                .reason(req.getReason())
                .build());

        if (sale.getStatus() == Sale.Status.PAID) {
            ledgerRepo.save(LedgerEntry.builder()
                    .entryDate(saved.getReturnDate())
                    .type(LedgerEntry.Type.EXPENSE)
                    .category("Refund")
                    .amount(refund)
                    .refType("RETURN")
                    .refId(saved.getId())
                    .note("Refund for sale #" + sale.getId())
                    .build());
        } else if (sale.getStatus() == Sale.Status.CREDIT && sale.getCustomerId() != null) {
            Customer c = customerRepo.findById(sale.getCustomerId()).orElse(null);
            if (c != null) {
                BigDecimal newBal = c.getCreditBalance().subtract(refund);
                c.setCreditBalance(newBal.signum() < 0 ? BigDecimal.ZERO : newBal);
                customerRepo.save(c);
            }
        }

        BigDecimal newTotal = sale.getTotal().subtract(refund);
        BigDecimal profitAdjust = refund.subtract(costImpact);
        sale.setTotal(newTotal.signum() < 0 ? BigDecimal.ZERO : newTotal);
        sale.setProfit(sale.getProfit().subtract(profitAdjust));
        saleRepo.save(sale);

        audit.log(AuditLog.Action.RETURN, "SaleReturn", saved.getId(),
                "Return " + req.getQuantity() + " × " + product.getSku()
                        + " from sale #" + sale.getId() + " refund=" + refund);
        return saved;
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void delete(@PathVariable Long id) {
        SaleReturn ret = repo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Return " + id));
        Sale sale = saleRepo.findById(ret.getSaleId()).orElse(null);
        Product product = productRepo.findById(ret.getProductId()).orElse(null);

        if (product != null) {
            product.setStock(product.getStock() - ret.getQuantity());
            productRepo.save(product);
            movementRepo.save(StockMovement.builder()
                    .productId(product.getId())
                    .type(StockMovement.MovementType.ADJUSTMENT)
                    .quantity(-ret.getQuantity())
                    .balanceAfter(product.getStock())
                    .refType("RETURN_REVERSAL")
                    .refId(ret.getId())
                    .note("Reverted return #" + ret.getId())
                    .build());
        }

        ledgerRepo.findAll().stream()
                .filter(e -> "RETURN".equals(e.getRefType()) && ret.getId().equals(e.getRefId()))
                .forEach(ledgerRepo::delete);

        if (sale != null) {
            sale.setTotal(sale.getTotal().add(ret.getRefundAmount()));
            BigDecimal profitAdjust = ret.getRefundAmount().subtract(
                    ret.getCostImpact() == null ? BigDecimal.ZERO : ret.getCostImpact());
            sale.setProfit(sale.getProfit().add(profitAdjust));
            saleRepo.save(sale);
        }

        repo.delete(ret);
        audit.log(AuditLog.Action.DELETE, "SaleReturn", id, "Reverted return #" + id);
    }
}
