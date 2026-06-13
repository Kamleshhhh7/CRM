package com.crm.purchase;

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
@RequestMapping("/api/purchases")
@RequiredArgsConstructor
public class PurchaseController {

    private final PurchaseRepository purchaseRepo;
    private final ProductRepository productRepo;
    private final LedgerRepository ledgerRepo;
    private final StockMovementRepository movementRepo;

    @GetMapping
    public List<Purchase> list() {
        return purchaseRepo.findAll(Sort.by(Sort.Direction.DESC, "purchaseDate", "id"));
    }

    @GetMapping("/{id}")
    public Purchase get(@PathVariable Long id) {
        return purchaseRepo.findById(id).orElseThrow(() -> new EntityNotFoundException("Purchase " + id));
    }

    @PostMapping
    @Transactional
    public Purchase create(@RequestBody Purchase purchase) {
        applyPurchase(purchase);
        return purchaseRepo.save(purchase);
    }

    @PutMapping("/{id}")
    @Transactional
    public Purchase update(@PathVariable Long id, @RequestBody Purchase body) {
        Purchase existing = get(id);
        reversePurchase(existing);
        purchaseRepo.delete(existing);
        purchaseRepo.flush();

        body.setId(null);
        applyPurchase(body);
        return purchaseRepo.save(body);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void delete(@PathVariable Long id) {
        Purchase existing = get(id);
        reversePurchase(existing);
        purchaseRepo.delete(existing);
    }

    private void applyPurchase(Purchase purchase) {
        if (purchase.getItems() == null || purchase.getItems().isEmpty()) {
            throw new IllegalArgumentException("Purchase must have at least one item");
        }

        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseItem item : purchase.getItems()) {
            Product p = productRepo.findById(item.getProductId())
                    .orElseThrow(() -> new EntityNotFoundException("Product " + item.getProductId()));
            BigDecimal qty = BigDecimal.valueOf(item.getQuantity());
            BigDecimal lineTotal = item.getUnitCost().multiply(qty);

            item.setLineTotal(lineTotal);
            item.setPurchase(purchase);
            total = total.add(lineTotal);

            p.setStock(p.getStock() + item.getQuantity());
            p.setCostPrice(item.getUnitCost());
            productRepo.save(p);

            movementRepo.save(StockMovement.builder()
                    .productId(p.getId())
                    .type(StockMovement.MovementType.PURCHASE)
                    .quantity(item.getQuantity())
                    .balanceAfter(p.getStock())
                    .refType("PURCHASE")
                    .note("Received " + item.getQuantity() + " × " + p.getName())
                    .build());
        }

        purchase.setTotal(total);
        if (purchase.getStatus() == null) purchase.setStatus(Purchase.Status.RECEIVED);
        Purchase saved = purchaseRepo.save(purchase);

        ledgerRepo.save(LedgerEntry.builder()
                .entryDate(saved.getPurchaseDate())
                .type(LedgerEntry.Type.EXPENSE)
                .category("Purchases")
                .amount(total)
                .refType("PURCHASE")
                .refId(saved.getId())
                .note("Purchase #" + saved.getId() + " from " + saved.getSupplierName())
                .build());
    }

    private void reversePurchase(Purchase purchase) {
        for (PurchaseItem item : purchase.getItems()) {
            Product p = productRepo.findById(item.getProductId()).orElse(null);
            if (p != null) {
                int newStock = p.getStock() - item.getQuantity();
                p.setStock(Math.max(0, newStock));
                productRepo.save(p);

                movementRepo.save(StockMovement.builder()
                        .productId(p.getId())
                        .type(StockMovement.MovementType.PURCHASE_REVERSAL)
                        .quantity(-item.getQuantity())
                        .balanceAfter(p.getStock())
                        .refType("PURCHASE")
                        .refId(purchase.getId())
                        .note("Purchase #" + purchase.getId() + " deleted / edited")
                        .build());
            }
        }
        ledgerRepo.findAll().stream()
                .filter(e -> "PURCHASE".equals(e.getRefType()) && purchase.getId().equals(e.getRefId()))
                .forEach(ledgerRepo::delete);
    }
}
