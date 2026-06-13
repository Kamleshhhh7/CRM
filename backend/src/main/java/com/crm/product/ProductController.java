package com.crm.product;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductRepository repo;
    private final AuditService audit;

    @GetMapping
    public List<Product> list() { return repo.findAll(); }

    @GetMapping("/low-stock")
    public List<Product> lowStock() { return repo.findLowStock(); }

    @GetMapping("/{id}")
    public Product get(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Product " + id));
    }

    @PostMapping
    public Product create(@Valid @RequestBody Product p) {
        p.setId(null);
        Product saved = repo.save(p);
        audit.log(AuditLog.Action.CREATE, "Product", saved.getId(), "Created product " + saved.getSku());
        return saved;
    }

    @PutMapping("/{id}")
    public Product update(@PathVariable Long id, @Valid @RequestBody Product body) {
        Product p = get(id);
        Integer oldStock = p.getStock();
        p.setSku(body.getSku());
        p.setName(body.getName());
        p.setCategory(body.getCategory());
        p.setUnitPrice(body.getUnitPrice());
        p.setCostPrice(body.getCostPrice());
        p.setStock(body.getStock());
        p.setReorderLevel(body.getReorderLevel());
        p.setExtra(body.getExtra() == null ? new java.util.HashMap<>() : body.getExtra());
        Product saved = repo.save(p);
        AuditLog.Action action = (oldStock != null && !oldStock.equals(saved.getStock()))
                ? AuditLog.Action.STOCK_ADJUST : AuditLog.Action.UPDATE;
        audit.log(action, "Product", saved.getId(),
                "Updated product " + saved.getSku() + " stock " + oldStock + "→" + saved.getStock());
        return saved;
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        Product p = repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Product " + id));
        repo.deleteById(id);
        audit.log(AuditLog.Action.DELETE, "Product", id, "Deleted product " + p.getSku());
    }

    @PostMapping("/import")
    public Map<String, Object> importCsv(@RequestParam("file") MultipartFile file) throws Exception {
        if (file.isEmpty()) throw new IllegalArgumentException("Empty file");
        int created = 0, updated = 0, skipped = 0;
        List<String> errors = new ArrayList<>();

        try (BufferedReader br = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String headerLine = br.readLine();
            if (headerLine == null) throw new IllegalArgumentException("File has no content");
            List<String> headers = splitCsv(headerLine.toLowerCase());
            Map<String, Integer> idx = new HashMap<>();
            for (int i = 0; i < headers.size(); i++) idx.put(headers.get(i).trim(), i);

            if (!idx.containsKey("sku") || !idx.containsKey("name")) {
                throw new IllegalArgumentException("CSV must have at least 'sku' and 'name' columns");
            }

            String line;
            int row = 1;
            while ((line = br.readLine()) != null) {
                row++;
                if (line.trim().isEmpty()) continue;
                try {
                    List<String> cells = splitCsv(line);
                    String sku = cell(cells, idx, "sku");
                    String name = cell(cells, idx, "name");
                    if (sku == null || sku.isBlank() || name == null || name.isBlank()) {
                        skipped++; errors.add("Row " + row + ": missing sku or name"); continue;
                    }

                    Product p = repo.findAll().stream()
                            .filter(x -> sku.equals(x.getSku()))
                            .findFirst()
                            .orElseGet(Product::new);
                    boolean isNew = p.getId() == null;

                    p.setSku(sku);
                    p.setName(name);
                    p.setCategory(cell(cells, idx, "category"));
                    p.setUnitPrice(parseNum(cell(cells, idx, "unitprice"), p.getUnitPrice()));
                    p.setCostPrice(parseNum(cell(cells, idx, "costprice"), p.getCostPrice()));
                    String stock = cell(cells, idx, "stock");
                    if (stock != null && !stock.isBlank()) p.setStock(Integer.parseInt(stock.trim()));
                    String reorder = cell(cells, idx, "reorderlevel");
                    if (reorder != null && !reorder.isBlank()) p.setReorderLevel(Integer.parseInt(reorder.trim()));
                    if (p.getUnitPrice() == null) p.setUnitPrice(BigDecimal.ZERO);
                    if (p.getCostPrice() == null) p.setCostPrice(BigDecimal.ZERO);
                    if (p.getStock() == null) p.setStock(0);
                    if (p.getReorderLevel() == null) p.setReorderLevel(5);

                    repo.save(p);
                    if (isNew) created++; else updated++;
                } catch (Exception e) {
                    skipped++;
                    errors.add("Row " + row + ": " + e.getMessage());
                }
            }
        }

        Map<String, Object> out = new HashMap<>();
        out.put("created", created);
        out.put("updated", updated);
        out.put("skipped", skipped);
        out.put("errors", errors);
        return out;
    }

    private static String cell(List<String> cells, Map<String, Integer> idx, String key) {
        Integer i = idx.get(key);
        if (i == null || i >= cells.size()) return null;
        String v = cells.get(i);
        return v == null ? null : v.trim();
    }

    private static BigDecimal parseNum(String s, BigDecimal fallback) {
        if (s == null || s.isBlank()) return fallback;
        return new BigDecimal(s.trim());
    }

    private static List<String> splitCsv(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') { cur.append('"'); i++; }
                else inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                out.add(cur.toString()); cur.setLength(0);
            } else {
                cur.append(c);
            }
        }
        out.add(cur.toString());
        return out;
    }
}
