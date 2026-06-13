package com.crm.report;

import com.crm.customer.CustomerRepository;
import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleItem;
import com.crm.sale.SaleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final SaleRepository saleRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final LedgerRepository ledgerRepo;

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        List<Sale> sales = saleRepo.findAll();
        BigDecimal totalSales = sales.stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal grossProfit = sales.stream().map(Sale::getProfit).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal stockValue = productRepo.findAll().stream()
                .map(p -> p.getCostPrice().multiply(BigDecimal.valueOf(p.getStock())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long lowStockCount = productRepo.findLowStock().size();
        long customerCount = customerRepo.count();

        BigDecimal expenses = ledgerRepo.findAll().stream()
                .filter(e -> e.getType() == LedgerEntry.Type.EXPENSE)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netProfit = totalSales.subtract(expenses);

        LocalDate today = LocalDate.now();
        BigDecimal todaysSales = nz(saleRepo.sumTotalOn(today));
        BigDecimal todaysProfit = nz(saleRepo.sumProfitOn(today));
        long todaysSalesCount = saleRepo.countOn(today);
        BigDecimal pendingPayments = nz(customerRepo.sumCreditBalance());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalSales", totalSales);
        out.put("grossProfit", grossProfit);
        out.put("totalProfit", grossProfit);
        out.put("netProfit", netProfit);
        out.put("totalExpenses", expenses);
        out.put("stockValue", stockValue);
        out.put("lowStockCount", lowStockCount);
        out.put("customerCount", customerCount);
        out.put("salesCount", sales.size());
        out.put("todaysSales", todaysSales);
        out.put("todaysProfit", todaysProfit);
        out.put("todaysSalesCount", todaysSalesCount);
        out.put("pendingPayments", pendingPayments);
        return out;
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    @GetMapping("/sales-trend")
    public List<Map<String, Object>> salesTrend(@RequestParam(defaultValue = "14") int days) {
        LocalDate from = LocalDate.now().minusDays(days - 1L);
        Map<LocalDate, BigDecimal> byDay = new TreeMap<>();
        for (int i = 0; i < days; i++) byDay.put(from.plusDays(i), BigDecimal.ZERO);

        for (Sale s : saleRepo.findAll()) {
            if (s.getSaleDate() != null && !s.getSaleDate().isBefore(from)) {
                byDay.merge(s.getSaleDate(), s.getTotal(), BigDecimal::add);
            }
        }

        List<Map<String, Object>> out = new ArrayList<>();
        byDay.forEach((d, v) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("date", d.toString());
            row.put("total", v);
            out.add(row);
        });
        return out;
    }

    @GetMapping("/top-products")
    public List<Map<String, Object>> topProducts() {
        Map<Long, Integer> qtyByProduct = new HashMap<>();
        for (Sale s : saleRepo.findAll()) {
            for (SaleItem it : s.getItems()) {
                qtyByProduct.merge(it.getProductId(), it.getQuantity(), Integer::sum);
            }
        }
        Map<Long, Product> byId = productRepo.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p));

        return qtyByProduct.entrySet().stream()
                .sorted(Map.Entry.<Long, Integer>comparingByValue().reversed())
                .limit(5)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    Product p = byId.get(e.getKey());
                    m.put("name", p != null ? p.getName() : "Unknown");
                    m.put("quantity", e.getValue());
                    return m;
                })
                .collect(Collectors.toList());
    }
}
