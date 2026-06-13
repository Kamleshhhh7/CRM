package com.crm.invoice;

import com.crm.customer.Customer;
import com.crm.customer.CustomerRepository;
import com.crm.product.Product;
import com.crm.product.ProductRepository;
import com.crm.sale.Sale;
import com.crm.sale.SaleItem;
import com.crm.sale.SaleRepository;
import com.crm.settings.Settings;
import com.crm.settings.SettingsRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final SaleRepository saleRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final SettingsRepository settingsRepo;

    private static final Font H1 = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(17, 24, 39));
    private static final Font H2 = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, new Color(17, 24, 39));
    private static final Font LABEL = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(107, 114, 128));
    private static final Font BODY = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(31, 41, 55));
    private static final Font BODY_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(17, 24, 39));
    private static final Font TABLE_HEAD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
    private static final Font TOTAL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, new Color(17, 24, 39));
    private static final Color BRAND = new Color(16, 185, 129);
    private static final Color BORDER = new Color(229, 231, 235);

    public byte[] render(Long saleId) {
        Sale sale = saleRepo.findById(saleId)
                .orElseThrow(() -> new EntityNotFoundException("Sale " + saleId));
        Settings settings = settingsRepo.findById(1L).orElse(Settings.builder().build());
        Customer customer = sale.getCustomerId() == null ? null
                : customerRepo.findById(sale.getCustomerId()).orElse(null);

        Map<Long, Product> products = new HashMap<>();
        for (SaleItem it : sale.getItems()) {
            productRepo.findById(it.getProductId()).ifPresent(p -> products.put(p.getId(), p));
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
        PdfWriter.getInstance(doc, out);
        doc.open();

        addHeader(doc, settings, sale);
        addParties(doc, settings, customer);
        addItemsTable(doc, sale, products, settings);
        addTotals(doc, sale, settings);
        addFooter(doc, settings);

        doc.close();
        return out.toByteArray();
    }

    private void addHeader(Document doc, Settings s, Sale sale) {
        PdfPTable head = new PdfPTable(2);
        head.setWidthPercentage(100);
        try { head.setWidths(new float[]{ 3, 2 }); } catch (DocumentException ignored) {}

        PdfPCell left = new PdfPCell();
        left.setBorder(Rectangle.NO_BORDER);
        left.addElement(new Paragraph(safe(s.getCompanyName()), H1));
        if (notBlank(s.getAddress())) left.addElement(new Paragraph(s.getAddress(), LABEL));
        if (notBlank(s.getContactEmail())) left.addElement(new Paragraph(s.getContactEmail(), LABEL));
        head.addCell(left);

        PdfPCell right = new PdfPCell();
        right.setBorder(Rectangle.NO_BORDER);
        right.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Paragraph title = new Paragraph("TAX INVOICE", H2);
        title.setAlignment(Element.ALIGN_RIGHT);
        right.addElement(title);
        right.addElement(rightAligned("Invoice #" + sale.getId(), BODY_BOLD));
        right.addElement(rightAligned(sale.getSaleDate().format(DateTimeFormatter.ofPattern("dd MMM yyyy")), BODY));
        right.addElement(rightAligned("Status: " + sale.getStatus(), LABEL));
        head.addCell(right);

        doc.add(head);
        doc.add(spacer(12));
        doc.add(divider());
        doc.add(spacer(12));
    }

    private void addParties(Document doc, Settings s, Customer c) {
        PdfPTable parties = new PdfPTable(2);
        parties.setWidthPercentage(100);

        PdfPCell billTo = new PdfPCell();
        billTo.setBorder(Rectangle.NO_BORDER);
        billTo.addElement(new Paragraph("BILL TO", LABEL));
        if (c == null) {
            billTo.addElement(new Paragraph("Walk-in customer", BODY_BOLD));
        } else {
            billTo.addElement(new Paragraph(c.getName(), BODY_BOLD));
            if (notBlank(c.getAddress())) billTo.addElement(new Paragraph(c.getAddress(), BODY));
            if (notBlank(c.getPhone())) billTo.addElement(new Paragraph(c.getPhone(), BODY));
            if (notBlank(c.getEmail())) billTo.addElement(new Paragraph(c.getEmail(), BODY));
        }
        parties.addCell(billTo);

        PdfPCell meta = new PdfPCell();
        meta.setBorder(Rectangle.NO_BORDER);
        meta.setHorizontalAlignment(Element.ALIGN_RIGHT);
        meta.addElement(rightAligned("PAYMENT", LABEL));
        meta.addElement(rightAligned(String.valueOf(s.getCurrencyCode()), BODY_BOLD));
        parties.addCell(meta);

        doc.add(parties);
        doc.add(spacer(16));
    }

    private void addItemsTable(Document doc, Sale sale, Map<Long, Product> products, Settings s) {
        PdfPTable t = new PdfPTable(new float[]{ 4, 8, 2, 3, 3 });
        t.setWidthPercentage(100);

        String[] heads = { "SKU", "Item", "Qty", "Unit Price", "Amount" };
        int[] align = { Element.ALIGN_LEFT, Element.ALIGN_LEFT, Element.ALIGN_CENTER, Element.ALIGN_RIGHT, Element.ALIGN_RIGHT };
        for (int i = 0; i < heads.length; i++) {
            PdfPCell h = new PdfPCell(new Phrase(heads[i], TABLE_HEAD));
            h.setBackgroundColor(BRAND);
            h.setPadding(8);
            h.setBorder(Rectangle.NO_BORDER);
            h.setHorizontalAlignment(align[i]);
            t.addCell(h);
        }

        boolean alt = false;
        for (SaleItem it : sale.getItems()) {
            Product p = products.get(it.getProductId());
            String sku = p != null ? p.getSku() : ("#" + it.getProductId());
            String name = p != null ? p.getName() : "Product " + it.getProductId();
            Color bg = alt ? new Color(249, 250, 251) : Color.WHITE;

            t.addCell(bodyCell(sku, Element.ALIGN_LEFT, bg));
            t.addCell(bodyCell(name, Element.ALIGN_LEFT, bg));
            t.addCell(bodyCell(String.valueOf(it.getQuantity()), Element.ALIGN_CENTER, bg));
            t.addCell(bodyCell(money(s, it.getUnitPrice()), Element.ALIGN_RIGHT, bg));
            t.addCell(bodyCell(money(s, it.getLineTotal()), Element.ALIGN_RIGHT, bg));
            alt = !alt;
        }

        doc.add(t);
        doc.add(spacer(12));
    }

    private void addTotals(Document doc, Sale sale, Settings s) {
        BigDecimal subtotal = sale.getTotal() == null ? BigDecimal.ZERO : sale.getTotal();
        double taxRate = s.getTaxRate() == null ? 0.0 : s.getTaxRate();
        BigDecimal tax = subtotal.multiply(BigDecimal.valueOf(taxRate))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal grand = subtotal.add(tax);
        boolean gstSplit = "INR".equalsIgnoreCase(s.getCurrencyCode()) && taxRate > 0;

        PdfPTable wrap = new PdfPTable(2);
        wrap.setWidthPercentage(100);
        try { wrap.setWidths(new float[]{ 3, 2 }); } catch (DocumentException ignored) {}

        PdfPCell spacer = new PdfPCell();
        spacer.setBorder(Rectangle.NO_BORDER);
        wrap.addCell(spacer);

        PdfPTable tot = new PdfPTable(2);
        tot.setWidthPercentage(100);
        tot.addCell(totalsCell("Subtotal", LABEL, Element.ALIGN_LEFT));
        tot.addCell(totalsCell(money(s, subtotal), BODY, Element.ALIGN_RIGHT));

        if (taxRate > 0) {
            if (gstSplit) {
                BigDecimal half = tax.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                String rateHalf = trimRate(taxRate / 2);
                tot.addCell(totalsCell("CGST (" + rateHalf + "%)", LABEL, Element.ALIGN_LEFT));
                tot.addCell(totalsCell(money(s, half), BODY, Element.ALIGN_RIGHT));
                tot.addCell(totalsCell("SGST (" + rateHalf + "%)", LABEL, Element.ALIGN_LEFT));
                tot.addCell(totalsCell(money(s, tax.subtract(half)), BODY, Element.ALIGN_RIGHT));
            } else {
                tot.addCell(totalsCell("Tax (" + trimRate(taxRate) + "%)", LABEL, Element.ALIGN_LEFT));
                tot.addCell(totalsCell(money(s, tax), BODY, Element.ALIGN_RIGHT));
            }
        }

        PdfPCell gLabel = new PdfPCell(new Phrase("Total", TOTAL));
        gLabel.setBorder(Rectangle.TOP);
        gLabel.setBorderColor(BORDER);
        gLabel.setPaddingTop(6);
        gLabel.setPaddingBottom(6);
        tot.addCell(gLabel);

        PdfPCell gValue = new PdfPCell(new Phrase(money(s, grand), TOTAL));
        gValue.setBorder(Rectangle.TOP);
        gValue.setBorderColor(BORDER);
        gValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
        gValue.setPaddingTop(6);
        gValue.setPaddingBottom(6);
        tot.addCell(gValue);

        PdfPCell totWrap = new PdfPCell(tot);
        totWrap.setBorder(Rectangle.NO_BORDER);
        wrap.addCell(totWrap);

        doc.add(wrap);
        doc.add(spacer(14));

        Paragraph words = new Paragraph(
                "Amount in words: " + NumberToWords.inWords(grand, s.getCurrencyCode()),
                FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, new Color(75, 85, 99)));
        doc.add(words);

        if (notBlank(sale.getNotes())) {
            doc.add(spacer(10));
            doc.add(new Paragraph("Notes: " + sale.getNotes(), LABEL));
        }
    }

    private void addFooter(Document doc, Settings s) {
        doc.add(spacer(24));
        doc.add(divider());
        doc.add(spacer(6));
        Paragraph p = new Paragraph(
                "This is a computer-generated invoice. Thank you for your business.",
                FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(156, 163, 175)));
        p.setAlignment(Element.ALIGN_CENTER);
        doc.add(p);
    }

    private static PdfPCell bodyCell(String text, int align, Color bg) {
        PdfPCell c = new PdfPCell(new Phrase(text, BODY));
        c.setBackgroundColor(bg);
        c.setHorizontalAlignment(align);
        c.setPadding(7);
        c.setBorder(Rectangle.BOTTOM);
        c.setBorderColor(BORDER);
        return c;
    }

    private static PdfPCell totalsCell(String text, Font font, int align) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setBorder(Rectangle.NO_BORDER);
        c.setHorizontalAlignment(align);
        c.setPaddingTop(4);
        c.setPaddingBottom(4);
        return c;
    }

    private static Paragraph rightAligned(String text, Font font) {
        Paragraph p = new Paragraph(text, font);
        p.setAlignment(Element.ALIGN_RIGHT);
        return p;
    }

    private static Paragraph spacer(float height) {
        Paragraph p = new Paragraph(" ");
        p.setLeading(height);
        return p;
    }

    private static PdfPTable divider() {
        PdfPTable t = new PdfPTable(1);
        t.setWidthPercentage(100);
        PdfPCell c = new PdfPCell();
        c.setBorder(Rectangle.BOTTOM);
        c.setBorderColor(BORDER);
        c.setFixedHeight(1);
        t.addCell(c);
        return t;
    }

    private static String money(Settings s, BigDecimal amount) {
        BigDecimal v = amount == null ? BigDecimal.ZERO : amount.setScale(2, RoundingMode.HALF_UP);
        String symbol = s.getCurrencySymbol() == null ? "" : s.getCurrencySymbol();
        return symbol + " " + v.toPlainString();
    }

    private static String trimRate(double r) {
        if (r == Math.floor(r)) return String.valueOf((int) r);
        return String.valueOf(r);
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }
    private static String safe(String s) { return s == null ? "" : s; }
}
