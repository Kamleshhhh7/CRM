package com.crm.backup;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import com.crm.customer.Customer;
import com.crm.customer.CustomerPayment;
import com.crm.customer.CustomerPaymentRepository;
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
import com.crm.task.TaskItem;
import com.crm.task.TaskRepository;
import com.crm.returns.SaleReturn;
import com.crm.returns.SaleReturnRepository;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.transaction.Transactional;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/backup")
@RequiredArgsConstructor
public class BackupController {

    private static final String BACKUP_VERSION = "1.0";

    private final CustomerRepository customerRepo;
    private final CustomerPaymentRepository customerPaymentRepo;
    private final ProductRepository productRepo;
    private final SaleRepository saleRepo;
    private final LedgerRepository ledgerRepo;
    private final StockMovementRepository stockRepo;
    private final TaskRepository taskRepo;
    private final SaleReturnRepository returnRepo;
    private final AuditService audit;
    private final JdbcTemplate jdbc;

    @Data
    public static class BackupPayload {
        private String version;
        private Instant createdAt;
        private List<Customer> customers;
        private List<CustomerPayment> customerPayments;
        private List<Product> products;
        private List<Sale> sales;
        private List<LedgerEntry> ledger;
        private List<StockMovement> stockMovements;
        private List<TaskItem> tasks;
        private List<SaleReturn> returns;
    }

    @GetMapping
    public void download(HttpServletResponse res) throws IOException {
        BackupPayload payload = buildPayload();
        String filename = "crm-backup-" + Instant.now().toString().replace(":", "-") + ".json";
        res.setContentType("application/json");
        res.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
        mapper().writerWithDefaultPrettyPrinter().writeValue(res.getOutputStream(), payload);
        audit.log(AuditLog.Action.CREATE, "Backup", null, "Backup exported: " + summary(payload));
    }

    @GetMapping("/preview")
    public Map<String, Object> preview() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("customers", customerRepo.count());
        m.put("products", productRepo.count());
        m.put("sales", saleRepo.count());
        m.put("ledger", ledgerRepo.count());
        m.put("tasks", taskRepo.count());
        m.put("returns", returnRepo.count());
        m.put("version", BACKUP_VERSION);
        return m;
    }

    @PostMapping("/restore")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public Map<String, Object> restore(@RequestParam(defaultValue = "false") boolean replace,
                                       @RequestBody BackupPayload payload) {
        if (payload == null) throw new IllegalArgumentException("Empty backup payload");
        if (payload.getVersion() != null && !payload.getVersion().startsWith("1.")) {
            throw new IllegalArgumentException("Unsupported backup version: " + payload.getVersion());
        }
        validate(payload);

        if (replace) {
            // Raw deletes to avoid JPA cascade quirks; order respects implicit FKs
            jdbc.update("delete from sale_return");
            jdbc.update("delete from task_item");
            jdbc.update("delete from stock_movement");
            jdbc.update("delete from ledger_entry");
            jdbc.update("delete from sale_item");
            jdbc.update("delete from sale");
            jdbc.update("delete from customer_payment");
            jdbc.update("delete from product");
            jdbc.update("delete from customer");
        }

        Map<String, Integer> loaded = new LinkedHashMap<>();
        loaded.put("customers",        insertCustomers(payload.getCustomers()));
        loaded.put("products",         insertProducts(payload.getProducts()));
        loaded.put("sales",            insertSales(payload.getSales()));
        loaded.put("customerPayments", insertCustomerPayments(payload.getCustomerPayments()));
        loaded.put("ledger",           insertLedger(payload.getLedger()));
        loaded.put("stockMovements",   insertStockMovements(payload.getStockMovements()));
        loaded.put("tasks",            insertTasks(payload.getTasks()));
        loaded.put("returns",          insertReturns(payload.getReturns()));

        audit.log(AuditLog.Action.CREATE, "Restore", null,
                "Restore " + (replace ? "REPLACE" : "MERGE") + ": " + loaded);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("mode", replace ? "replace" : "merge");
        out.put("loaded", loaded);
        return out;
    }

    private int insertCustomers(List<Customer> list) {
        if (list == null) return 0;
        int n = 0;
        for (Customer c : list) {
            if (c.getId() == null) continue;
            jdbc.update("merge into customer (id, name, email, phone, address, credit_balance, created_at, extra) " +
                            "key(id) values (?,?,?,?,?,?,?,?)",
                    c.getId(), c.getName(), c.getEmail(), c.getPhone(), c.getAddress(),
                    c.getCreditBalance() == null ? BigDecimal.ZERO : c.getCreditBalance(),
                    tsOf(c.getCreatedAt()), mapToExtraString(c.getExtra()));
            n++;
        }
        return n;
    }

    private int insertProducts(List<Product> list) {
        if (list == null) return 0;
        int n = 0;
        for (Product p : list) {
            if (p.getId() == null) continue;
            jdbc.update("merge into product (id, sku, name, category, unit_price, cost_price, stock, reorder_level, created_at, extra) " +
                            "key(id) values (?,?,?,?,?,?,?,?,?,?)",
                    p.getId(), p.getSku(), p.getName(), p.getCategory(),
                    p.getUnitPrice(), p.getCostPrice(), p.getStock(), p.getReorderLevel(),
                    tsOf(p.getCreatedAt()), mapToExtraString(p.getExtra()));
            n++;
        }
        return n;
    }

    private int insertSales(List<Sale> list) {
        if (list == null) return 0;
        int n = 0;
        for (Sale s : list) {
            if (s.getId() == null) continue;
            jdbc.update("merge into sale (id, customer_id, sale_date, total, profit, status, notes, extra) " +
                            "key(id) values (?,?,?,?,?,?,?,?)",
                    s.getId(), s.getCustomerId(), dateOf(s.getSaleDate()),
                    s.getTotal(), s.getProfit(),
                    s.getStatus() == null ? "PAID" : s.getStatus().name(),
                    s.getNotes(), mapToExtraString(s.getExtra()));
            if (s.getItems() != null) {
                for (SaleItem it : s.getItems()) {
                    if (it.getId() == null) continue;
                    jdbc.update("merge into sale_item (id, sale_id, product_id, quantity, unit_price, cost_price, line_total) " +
                                    "key(id) values (?,?,?,?,?,?,?)",
                            it.getId(), s.getId(), it.getProductId(), it.getQuantity(),
                            it.getUnitPrice(), it.getCostPrice(), it.getLineTotal());
                }
            }
            n++;
        }
        return n;
    }

    private int insertCustomerPayments(List<CustomerPayment> list) {
        if (list == null) return 0;
        int n = 0;
        for (CustomerPayment p : list) {
            if (p.getId() == null) continue;
            jdbc.update("merge into customer_payment (id, customer_id, payment_date, amount, method, note) " +
                            "key(id) values (?,?,?,?,?,?)",
                    p.getId(), p.getCustomerId(), dateOf(p.getPaymentDate()),
                    p.getAmount(), p.getMethod(), p.getNote());
            n++;
        }
        return n;
    }

    private int insertLedger(List<LedgerEntry> list) {
        if (list == null) return 0;
        int n = 0;
        for (LedgerEntry e : list) {
            if (e.getId() == null) continue;
            jdbc.update("merge into ledger_entry (id, entry_date, type, category, amount, ref_type, ref_id, note) " +
                            "key(id) values (?,?,?,?,?,?,?,?)",
                    e.getId(), dateOf(e.getEntryDate()),
                    e.getType() == null ? null : e.getType().name(),
                    e.getCategory(), e.getAmount(), e.getRefType(), e.getRefId(), e.getNote());
            n++;
        }
        return n;
    }

    private int insertStockMovements(List<StockMovement> list) {
        if (list == null) return 0;
        int n = 0;
        for (StockMovement m : list) {
            if (m.getId() == null) continue;
            jdbc.update("merge into stock_movement (id, product_id, type, quantity, balance_after, ref_type, ref_id, note, created_at) " +
                            "key(id) values (?,?,?,?,?,?,?,?,?)",
                    m.getId(), m.getProductId(),
                    m.getType() == null ? null : m.getType().name(),
                    m.getQuantity(), m.getBalanceAfter(), m.getRefType(), m.getRefId(),
                    m.getNote(), tsOf(m.getCreatedAt()));
            n++;
        }
        return n;
    }

    private int insertTasks(List<TaskItem> list) {
        if (list == null) return 0;
        int n = 0;
        for (TaskItem t : list) {
            if (t.getId() == null) continue;
            jdbc.update("merge into task_item (id, customer_id, title, type, status, due_date, notes, assigned_to, created_at, completed_at) " +
                            "key(id) values (?,?,?,?,?,?,?,?,?,?)",
                    t.getId(), t.getCustomerId(), t.getTitle(),
                    t.getType() == null ? "OTHER" : t.getType().name(),
                    t.getStatus() == null ? "PENDING" : t.getStatus().name(),
                    dateOf(t.getDueDate()), t.getNotes(), t.getAssignedTo(),
                    tsOf(t.getCreatedAt()), tsOf(t.getCompletedAt()));
            n++;
        }
        return n;
    }

    private int insertReturns(List<SaleReturn> list) {
        if (list == null) return 0;
        int n = 0;
        for (SaleReturn r : list) {
            if (r.getId() == null) continue;
            jdbc.update("merge into sale_return (id, sale_id, product_id, quantity, refund_amount, cost_impact, reason, return_date) " +
                            "key(id) values (?,?,?,?,?,?,?,?)",
                    r.getId(), r.getSaleId(), r.getProductId(), r.getQuantity(),
                    r.getRefundAmount(), r.getCostImpact(), r.getReason(),
                    dateOf(r.getReturnDate()));
            n++;
        }
        return n;
    }

    private static java.sql.Date dateOf(LocalDate d) { return d == null ? null : java.sql.Date.valueOf(d); }
    private static Timestamp tsOf(Instant i) { return i == null ? null : Timestamp.from(i); }

    private String mapToExtraString(Map<String, String> extra) {
        if (extra == null || extra.isEmpty()) return null;
        try {
            return mapper().writeValueAsString(extra);
        } catch (Exception e) {
            return null;
        }
    }

    private BackupPayload buildPayload() {
        BackupPayload p = new BackupPayload();
        p.setVersion(BACKUP_VERSION);
        p.setCreatedAt(Instant.now());
        p.setCustomers(customerRepo.findAll());
        p.setCustomerPayments(customerPaymentRepo.findAll());
        p.setProducts(productRepo.findAll());
        p.setSales(saleRepo.findAll());
        p.setLedger(ledgerRepo.findAll());
        p.setStockMovements(stockRepo.findAll());
        p.setTasks(taskRepo.findAll());
        p.setReturns(returnRepo.findAll());
        return p;
    }

    private void validate(BackupPayload p) {
        if (p.getProducts() != null) {
            Set<String> seenSkus = new HashSet<>();
            for (Product product : p.getProducts()) {
                if (product.getSku() == null || product.getSku().isBlank())
                    throw new IllegalArgumentException("Product with missing SKU in backup");
                if (!seenSkus.add(product.getSku()))
                    throw new IllegalArgumentException("Duplicate product SKU in backup: " + product.getSku());
            }
        }
        if (p.getCustomers() != null) {
            for (Customer c : p.getCustomers()) {
                if (c.getName() == null || c.getName().isBlank())
                    throw new IllegalArgumentException("Customer with missing name in backup");
            }
        }
    }

    private static String summary(BackupPayload p) {
        return "customers=" + sizeOf(p.getCustomers())
                + " products=" + sizeOf(p.getProducts())
                + " sales=" + sizeOf(p.getSales())
                + " ledger=" + sizeOf(p.getLedger())
                + " tasks=" + sizeOf(p.getTasks());
    }

    private static int sizeOf(Collection<?> c) { return c == null ? 0 : c.size(); }

    private static ObjectMapper mapper() {
        ObjectMapper m = new ObjectMapper();
        m.registerModule(new JavaTimeModule());
        m.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        m.setSerializationInclusion(JsonInclude.Include.NON_NULL);
        return m;
    }
}
