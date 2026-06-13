package com.crm.backup;

import com.crm.customer.Customer;
import com.crm.customer.CustomerRepository;
import com.crm.finance.LedgerEntry;
import com.crm.finance.LedgerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleItem;
import com.crm.sale.SaleRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.awt.Color;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/export")
@RequiredArgsConstructor
public class ExportController {

    private final CustomerRepository customerRepo;
    private final ProductRepository productRepo;
    private final SaleRepository saleRepo;
    private final LedgerRepository ledgerRepo;

    @GetMapping(value = "/customers.csv", produces = "text/csv")
    public void customersCsv(HttpServletResponse res) throws IOException {
        setDownload(res, "text/csv", "customers.csv");
        CsvWriter w = new CsvWriter(res.getOutputStream());
        w.writeRow(Arrays.asList("id", "name", "email", "phone", "address", "credit_balance", "created_at"));
        for (Customer c : customerRepo.findAll()) {
            w.writeRow(Arrays.asList(
                    id(c.getId()), s(c.getName()), s(c.getEmail()), s(c.getPhone()),
                    s(c.getAddress()), money(c.getCreditBalance()),
                    c.getCreatedAt() == null ? "" : c.getCreatedAt().toString()
            ));
        }
        w.flush();
    }

    @GetMapping(value = "/products.csv", produces = "text/csv")
    public void productsCsv(HttpServletResponse res) throws IOException {
        setDownload(res, "text/csv", "products.csv");
        CsvWriter w = new CsvWriter(res.getOutputStream());
        w.writeRow(Arrays.asList("id", "sku", "name", "category", "unit_price", "cost_price", "stock", "reorder_level"));
        for (Product p : productRepo.findAll()) {
            w.writeRow(Arrays.asList(
                    id(p.getId()), s(p.getSku()), s(p.getName()), s(p.getCategory()),
                    money(p.getUnitPrice()), money(p.getCostPrice()),
                    String.valueOf(p.getStock()), String.valueOf(p.getReorderLevel())
            ));
        }
        w.flush();
    }

    @GetMapping(value = "/sales.csv", produces = "text/csv")
    public void salesCsv(HttpServletResponse res) throws IOException {
        setDownload(res, "text/csv", "sales.csv");
        CsvWriter w = new CsvWriter(res.getOutputStream());
        w.writeRow(Arrays.asList("sale_id", "sale_date", "status", "customer_id", "product_id",
                "quantity", "unit_price", "cost_price", "line_total", "sale_total", "sale_profit"));
        for (Sale sale : saleRepo.findAll()) {
            for (SaleItem it : sale.getItems()) {
                w.writeRow(Arrays.asList(
                        id(sale.getId()),
                        sale.getSaleDate() == null ? "" : sale.getSaleDate().toString(),
                        sale.getStatus() == null ? "" : sale.getStatus().name(),
                        id(sale.getCustomerId()),
                        id(it.getProductId()),
                        String.valueOf(it.getQuantity()),
                        money(it.getUnitPrice()), money(it.getCostPrice()),
                        money(it.getLineTotal()),
                        money(sale.getTotal()), money(sale.getProfit())
                ));
            }
        }
        w.flush();
    }

    @GetMapping(value = "/finance.csv", produces = "text/csv")
    public void financeCsv(HttpServletResponse res) throws IOException {
        setDownload(res, "text/csv", "finance.csv");
        CsvWriter w = new CsvWriter(res.getOutputStream());
        w.writeRow(Arrays.asList("id", "entry_date", "type", "category", "amount", "ref_type", "ref_id", "note"));
        for (LedgerEntry e : ledgerRepo.findAll()) {
            w.writeRow(Arrays.asList(
                    id(e.getId()),
                    e.getEntryDate() == null ? "" : e.getEntryDate().toString(),
                    e.getType() == null ? "" : e.getType().name(),
                    s(e.getCategory()), money(e.getAmount()),
                    s(e.getRefType()), id(e.getRefId()), s(e.getNote())
            ));
        }
        w.flush();
    }

    @GetMapping(value = "/customers.xlsx")
    public void customersXlsx(HttpServletResponse res) throws IOException {
        setDownload(res, "application/vnd.ms-excel", "customers.xls");
        ExcelXmlWriter w = new ExcelXmlWriter(res.getOutputStream(), "Customers");
        w.header("ID", "Name", "Email", "Phone", "Address", "Credit Balance");
        for (Customer c : customerRepo.findAll()) {
            w.row(c.getId(), c.getName(), c.getEmail(), c.getPhone(), c.getAddress(), c.getCreditBalance());
        }
        w.close();
    }

    @GetMapping(value = "/products.xlsx")
    public void productsXlsx(HttpServletResponse res) throws IOException {
        setDownload(res, "application/vnd.ms-excel", "products.xls");
        ExcelXmlWriter w = new ExcelXmlWriter(res.getOutputStream(), "Products");
        w.header("ID", "SKU", "Name", "Category", "Unit Price", "Cost Price", "Stock", "Reorder Level");
        for (Product p : productRepo.findAll()) {
            w.row(p.getId(), p.getSku(), p.getName(), p.getCategory(),
                    p.getUnitPrice(), p.getCostPrice(), p.getStock(), p.getReorderLevel());
        }
        w.close();
    }

    @GetMapping(value = "/sales.xlsx")
    public void salesXlsx(HttpServletResponse res) throws IOException {
        setDownload(res, "application/vnd.ms-excel", "sales.xls");
        ExcelXmlWriter w = new ExcelXmlWriter(res.getOutputStream(), "Sales");
        w.header("Sale ID", "Date", "Status", "Customer ID", "Total", "Profit", "Items");
        for (Sale sale : saleRepo.findAll()) {
            int items = sale.getItems() == null ? 0
                    : sale.getItems().stream().mapToInt(i -> i.getQuantity() == null ? 0 : i.getQuantity()).sum();
            w.row(sale.getId(), sale.getSaleDate(), sale.getStatus(), sale.getCustomerId(),
                    sale.getTotal(), sale.getProfit(), items);
        }
        w.close();
    }

    @GetMapping(value = "/finance.xlsx")
    public void financeXlsx(HttpServletResponse res) throws IOException {
        setDownload(res, "application/vnd.ms-excel", "finance.xls");
        ExcelXmlWriter w = new ExcelXmlWriter(res.getOutputStream(), "Finance");
        w.header("ID", "Date", "Type", "Category", "Amount", "Ref Type", "Ref ID", "Note");
        for (LedgerEntry e : ledgerRepo.findAll()) {
            w.row(e.getId(), e.getEntryDate(), e.getType(), e.getCategory(),
                    e.getAmount(), e.getRefType(), e.getRefId(), e.getNote());
        }
        w.close();
    }

    @GetMapping(value = "/customers.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public void customersPdf(HttpServletResponse res) throws IOException {
        setDownload(res, "application/pdf", "customers.pdf");
        writePdfTable(res.getOutputStream(), "Customers",
                List.of("ID", "Name", "Email", "Phone", "Credit Balance"),
                customerRepo.findAll().stream().map(c -> List.of(
                        String.valueOf(c.getId()),
                        nv(c.getName()), nv(c.getEmail()), nv(c.getPhone()),
                        money(c.getCreditBalance())
                )).toList());
    }

    @GetMapping(value = "/products.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public void productsPdf(HttpServletResponse res) throws IOException {
        setDownload(res, "application/pdf", "products.pdf");
        writePdfTable(res.getOutputStream(), "Products",
                List.of("SKU", "Name", "Category", "Price", "Cost", "Stock"),
                productRepo.findAll().stream().map(p -> List.of(
                        nv(p.getSku()), nv(p.getName()), nv(p.getCategory()),
                        money(p.getUnitPrice()), money(p.getCostPrice()),
                        String.valueOf(p.getStock())
                )).toList());
    }

    @GetMapping(value = "/sales.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public void salesPdf(HttpServletResponse res) throws IOException {
        setDownload(res, "application/pdf", "sales.pdf");
        writePdfTable(res.getOutputStream(), "Sales",
                List.of("ID", "Date", "Status", "Total", "Profit"),
                saleRepo.findAll().stream().map(s -> List.of(
                        String.valueOf(s.getId()),
                        s.getSaleDate() == null ? "" : s.getSaleDate().toString(),
                        s.getStatus() == null ? "" : s.getStatus().name(),
                        money(s.getTotal()), money(s.getProfit())
                )).toList());
    }

    @GetMapping(value = "/finance.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public void financePdf(HttpServletResponse res) throws IOException {
        setDownload(res, "application/pdf", "finance.pdf");
        writePdfTable(res.getOutputStream(), "Ledger",
                List.of("Date", "Type", "Category", "Amount", "Ref"),
                ledgerRepo.findAll().stream().map(e -> List.of(
                        e.getEntryDate() == null ? "" : e.getEntryDate().toString(),
                        e.getType() == null ? "" : e.getType().name(),
                        nv(e.getCategory()), money(e.getAmount()),
                        (nv(e.getRefType()) + " " + (e.getRefId() == null ? "" : e.getRefId())).trim()
                )).toList());
    }

    private void writePdfTable(OutputStream out, String title, List<String> headers, List<List<String>> rows) throws IOException {
        try {
            Document doc = new Document(PageSize.A4.rotate(), 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(30, 41, 59));
            Font small = FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(100, 116, 139));
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(30, 41, 59));

            doc.add(new Paragraph(title, titleFont));
            doc.add(new Paragraph("Generated " + LocalDate.now().toString(), small));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(headers.size());
            table.setWidthPercentage(100);
            Color headBg = new Color(79, 70, 229);
            for (String h : headers) {
                PdfPCell cell = new PdfPCell(new Paragraph(h, headerFont));
                cell.setBackgroundColor(headBg);
                cell.setPadding(6);
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                table.addCell(cell);
            }
            boolean alt = false;
            for (List<String> row : rows) {
                Color bg = alt ? new Color(248, 250, 252) : Color.WHITE;
                for (String v : row) {
                    PdfPCell cell = new PdfPCell(new Paragraph(v == null ? "" : v, bodyFont));
                    cell.setBackgroundColor(bg);
                    cell.setPadding(5);
                    table.addCell(cell);
                }
                alt = !alt;
            }
            doc.add(table);
            doc.close();
        } catch (Exception e) {
            throw new IOException("Failed to render PDF: " + e.getMessage(), e);
        }
    }

    private static void setDownload(HttpServletResponse res, String contentType, String filename) {
        res.setContentType(contentType);
        res.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
    }

    private static String s(String v) { return v == null ? "" : v; }
    private static String nv(String v) { return v == null ? "" : v; }
    private static String id(Long v) { return v == null ? "" : v.toString(); }
    private static String money(BigDecimal v) { return v == null ? "0" : v.toPlainString(); }
}
