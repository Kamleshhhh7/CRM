package com.crm.backup;

import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.temporal.Temporal;

/**
 * Minimal SpreadsheetML 2003 writer. Produces .xls files that open natively in Excel and LibreOffice
 * without requiring Apache POI on the classpath.
 */
class ExcelXmlWriter {

    private final Writer out;

    ExcelXmlWriter(OutputStream os, String sheetName) throws IOException {
        this.out = new OutputStreamWriter(os, StandardCharsets.UTF_8);
        out.write("<?xml version=\"1.0\"?>\n");
        out.write("<?mso-application progid=\"Excel.Sheet\"?>\n");
        out.write("<Workbook xmlns=\"urn:schemas-microsoft-com:office:spreadsheet\"\n");
        out.write(" xmlns:ss=\"urn:schemas-microsoft-com:office:spreadsheet\">\n");
        out.write("<Styles>\n");
        out.write("<Style ss:ID=\"header\"><Font ss:Bold=\"1\" ss:Color=\"#FFFFFF\"/>");
        out.write("<Interior ss:Color=\"#4F46E5\" ss:Pattern=\"Solid\"/></Style>\n");
        out.write("</Styles>\n");
        out.write("<Worksheet ss:Name=\"" + xml(sheetName) + "\">\n<Table>\n");
    }

    void header(String... cells) throws IOException {
        out.write("<Row>");
        for (String c : cells) {
            out.write("<Cell ss:StyleID=\"header\"><Data ss:Type=\"String\">" + xml(c) + "</Data></Cell>");
        }
        out.write("</Row>\n");
    }

    void row(Object... cells) throws IOException {
        out.write("<Row>");
        for (Object c : cells) {
            if (c == null) {
                out.write("<Cell><Data ss:Type=\"String\"></Data></Cell>");
            } else if (c instanceof Number || c instanceof BigDecimal) {
                out.write("<Cell><Data ss:Type=\"Number\">" + c + "</Data></Cell>");
            } else if (c instanceof LocalDate || c instanceof Temporal) {
                out.write("<Cell><Data ss:Type=\"String\">" + xml(c.toString()) + "</Data></Cell>");
            } else {
                out.write("<Cell><Data ss:Type=\"String\">" + xml(c.toString()) + "</Data></Cell>");
            }
        }
        out.write("</Row>\n");
    }

    void close() throws IOException {
        out.write("</Table>\n</Worksheet>\n</Workbook>\n");
        out.flush();
    }

    private static String xml(String v) {
        if (v == null) return "";
        return v.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
