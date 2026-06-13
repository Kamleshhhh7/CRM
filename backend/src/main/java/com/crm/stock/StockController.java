package com.crm.stock;

import com.crm.product.Product;
import com.crm.product.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
public class StockController {

    private final StockMovementRepository movements;
    private final ProductRepository products;

    @Data
    public static class AdjustmentRequest {
        private Long productId;
        private Integer delta;
        private String note;
    }

    @GetMapping("/movements")
    public List<StockMovement> list(@RequestParam(required = false) Long productId) {
        if (productId != null) {
            return movements.findByProductIdOrderByCreatedAtDescIdDesc(productId);
        }
        return movements.findTop200ByOrderByCreatedAtDescIdDesc();
    }

    @PostMapping("/adjustments")
    @Transactional
    public StockMovement adjust(@Valid @RequestBody AdjustmentRequest req) {
        if (req.getProductId() == null || req.getDelta() == null) {
            throw new IllegalArgumentException("productId and delta required");
        }
        Product p = products.findById(req.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product " + req.getProductId()));
        int newStock = p.getStock() + req.getDelta();
        if (newStock < 0) throw new IllegalArgumentException("Adjustment would make stock negative");
        p.setStock(newStock);
        products.save(p);

        return movements.save(StockMovement.builder()
                .productId(p.getId())
                .type(StockMovement.MovementType.ADJUSTMENT)
                .quantity(req.getDelta())
                .balanceAfter(newStock)
                .note(req.getNote())
                .build());
    }
}
