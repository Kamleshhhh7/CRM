package com.crm.invoice;

import java.math.BigDecimal;
import java.math.RoundingMode;

final class NumberToWords {

    private static final String[] BELOW_20 = {
            "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
            "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
            "seventeen", "eighteen", "nineteen"
    };
    private static final String[] TENS = {
            "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"
    };

    private NumberToWords() {}

    static String inWords(BigDecimal amount, String currencyCode) {
        BigDecimal rounded = amount == null ? BigDecimal.ZERO : amount.setScale(2, RoundingMode.HALF_UP);
        long whole = rounded.longValue();
        int fraction = rounded.subtract(BigDecimal.valueOf(whole))
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .intValue();

        boolean indian = "INR".equalsIgnoreCase(currencyCode);
        String majorUnit = indian ? "rupees" : currencyLabel(currencyCode);
        String minorUnit = indian ? "paise" : "cents";

        StringBuilder sb = new StringBuilder();
        sb.append(indian ? indianWords(whole) : internationalWords(whole));
        sb.append(" ").append(majorUnit);
        if (fraction > 0) {
            sb.append(" and ").append(internationalWords(fraction)).append(" ").append(minorUnit);
        }
        sb.append(" only");
        return capitalize(sb.toString().trim().replaceAll("\\s+", " "));
    }

    private static String currencyLabel(String code) {
        if (code == null || code.isBlank()) return "units";
        return code.toLowerCase();
    }

    private static String internationalWords(long n) {
        if (n == 0) return "zero";
        if (n < 0) return "minus " + internationalWords(-n);
        StringBuilder sb = new StringBuilder();
        if (n >= 1_000_000_000L) {
            sb.append(internationalWords(n / 1_000_000_000L)).append(" billion ");
            n %= 1_000_000_000L;
        }
        if (n >= 1_000_000L) {
            sb.append(internationalWords(n / 1_000_000L)).append(" million ");
            n %= 1_000_000L;
        }
        if (n >= 1_000L) {
            sb.append(internationalWords(n / 1_000L)).append(" thousand ");
            n %= 1_000L;
        }
        if (n >= 100) {
            sb.append(BELOW_20[(int) (n / 100)]).append(" hundred ");
            n %= 100;
        }
        if (n > 0) {
            if (sb.length() > 0) sb.append("and ");
            if (n < 20) sb.append(BELOW_20[(int) n]);
            else {
                sb.append(TENS[(int) (n / 10)]);
                if (n % 10 > 0) sb.append("-").append(BELOW_20[(int) (n % 10)]);
            }
        }
        return sb.toString().trim();
    }

    private static String indianWords(long n) {
        if (n == 0) return "zero";
        if (n < 0) return "minus " + indianWords(-n);
        StringBuilder sb = new StringBuilder();
        if (n >= 10_000_000L) {
            sb.append(indianWords(n / 10_000_000L)).append(" crore ");
            n %= 10_000_000L;
        }
        if (n >= 100_000L) {
            sb.append(indianWords(n / 100_000L)).append(" lakh ");
            n %= 100_000L;
        }
        if (n >= 1_000L) {
            sb.append(indianWords(n / 1_000L)).append(" thousand ");
            n %= 1_000L;
        }
        if (n >= 100) {
            sb.append(BELOW_20[(int) (n / 100)]).append(" hundred ");
            n %= 100;
        }
        if (n > 0) {
            if (sb.length() > 0) sb.append("and ");
            if (n < 20) sb.append(BELOW_20[(int) n]);
            else {
                sb.append(TENS[(int) (n / 10)]);
                if (n % 10 > 0) sb.append("-").append(BELOW_20[(int) (n % 10)]);
            }
        }
        return sb.toString().trim();
    }

    private static String capitalize(String s) {
        if (s.isEmpty()) return s;
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
