package com.crm.config;

import com.crm.auth.AppUser;
import com.crm.auth.AppUserRepository;
import com.crm.customer.Customer;
import com.crm.customer.CustomerRepository;
import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleItem;
import com.crm.sale.SaleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final AppUserRepository userRepo;
    private final PasswordEncoder encoder;
    private final CustomerRepository customers;
    private final ProductRepository products;
    private final SaleRepository sales;
    private final LedgerRepository ledger;

    @Override
    public void run(String... args) {
        seedAdmin();
        if (customers.count() > 0) return;
        seedDemoData();
    }

    private void seedAdmin() {
        upsertUser("admin", "admin123", "Administrator", "admin@crm.local", "ADMIN");
        upsertUser("staff", "staff123", "Shop Staff", "staff@crm.local", "STAFF");
    }

    private void upsertUser(String username, String rawPassword, String name, String email, String role) {
        var existing = userRepo.findByUsername(username).orElse(null);
        if (existing == null) {
            userRepo.save(AppUser.builder()
                    .username(username)
                    .password(encoder.encode(rawPassword))
                    .name(name)
                    .email(email)
                    .role(role)
                    .build());
        } else if (existing.getEmail() == null || existing.getEmail().isBlank()) {
            existing.setEmail(email);
            userRepo.save(existing);
        }
    }

    private void seedDemoData() {
        customers.saveAll(List.of(
                Customer.builder().name("Acme Corp").email("ops@acme.com").phone("555-0101").address("NY").creditBalance(BigDecimal.ZERO).build(),
                Customer.builder().name("Globex Ltd").email("hi@globex.io").phone("555-0102").address("SF").creditBalance(BigDecimal.ZERO).build(),
                Customer.builder().name("Initech").email("sales@initech.com").phone("555-0103").address("Austin").creditBalance(BigDecimal.ZERO).build()
        ));

        Product p1 = products.save(Product.builder().sku("SKU-001").name("Wireless Mouse").category("Electronics")
                .unitPrice(new BigDecimal("29.99")).costPrice(new BigDecimal("15.00")).stock(120).reorderLevel(20).build());
        Product p2 = products.save(Product.builder().sku("SKU-002").name("Mechanical Keyboard").category("Electronics")
                .unitPrice(new BigDecimal("89.00")).costPrice(new BigDecimal("45.00")).stock(40).reorderLevel(10).build());
        Product p3 = products.save(Product.builder().sku("SKU-003").name("USB-C Hub").category("Accessories")
                .unitPrice(new BigDecimal("39.50")).costPrice(new BigDecimal("18.00")).stock(8).reorderLevel(10).build());
        Product p4 = products.save(Product.builder().sku("SKU-004").name("Monitor Stand").category("Furniture")
                .unitPrice(new BigDecimal("59.00")).costPrice(new BigDecimal("28.00")).stock(25).reorderLevel(5).build());

        seedSale(p1, 5, LocalDate.now().minusDays(6));
        seedSale(p2, 2, LocalDate.now().minusDays(4));
        seedSale(p1, 3, LocalDate.now().minusDays(2));
        seedSale(p4, 1, LocalDate.now().minusDays(1));
        seedSale(p3, 2, LocalDate.now());
    }

    private void seedSale(Product p, int qty, LocalDate date) {
        BigDecimal line = p.getUnitPrice().multiply(BigDecimal.valueOf(qty));
        BigDecimal profit = p.getUnitPrice().subtract(p.getCostPrice()).multiply(BigDecimal.valueOf(qty));

        Sale s = Sale.builder().saleDate(date).total(line).profit(profit).status(Sale.Status.PAID).build();
        SaleItem it = SaleItem.builder().productId(p.getId()).quantity(qty).unitPrice(p.getUnitPrice())
                .costPrice(p.getCostPrice()).lineTotal(line).sale(s).build();
        s.getItems().add(it);
        sales.save(s);

        p.setStock(p.getStock() - qty);
        products.save(p);

        ledger.save(LedgerEntry.builder().entryDate(date).type(LedgerEntry.Type.INCOME)
                .category("Sales").amount(line).refType("SALE").note("Seed sale").build());
    }
}
