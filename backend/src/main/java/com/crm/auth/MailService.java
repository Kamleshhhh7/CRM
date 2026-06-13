package com.crm.auth;

import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

@Slf4j
@Service
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean enabled;

    @Value("${app.mail.from:no-reply@crm.local}")
    private String fromAddress;

    @Value("${app.mail.from-name:CRM Suite}")
    private String fromName;

    public MailService(@Autowired(required = false) JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendPasswordReset(String to, String recipientName, String resetUrl) {
        String subject = "Reset your CRM Suite password";
        String html = buildResetHtml(recipientName, resetUrl);
        String text = "Hi " + safe(recipientName) + ",\n\n"
                + "We received a request to reset your password. Use the link below (valid for 30 minutes):\n\n"
                + resetUrl + "\n\n"
                + "If you didn't request this, you can ignore this email.\n";
        send(to, subject, text, html);
    }

    private void send(String to, String subject, String text, String html) {
        if (!enabled || mailSender == null) {
            log.info("=== [mail disabled] ===");
            log.info("To:      {}", to);
            log.info("Subject: {}", subject);
            log.info("Body:\n{}", text);
            log.info("=======================");
            return;
        }
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setFrom(new InternetAddress(fromAddress, fromName));
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text, html);
            mailSender.send(mime);
            log.info("Password reset email sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        }
    }

    private String buildResetHtml(String recipientName, String resetUrl) {
        return "<!doctype html><html><body style=\"font-family:Helvetica,Arial,sans-serif;background:#f8fafc;padding:24px\">"
                + "<div style=\"max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #e5e7eb\">"
                + "<h2 style=\"color:#111827;margin:0 0 12px\">Reset your password</h2>"
                + "<p style=\"color:#4b5563;font-size:14px;line-height:1.6\">Hi " + safe(recipientName) + ",</p>"
                + "<p style=\"color:#4b5563;font-size:14px;line-height:1.6\">We received a request to reset your CRM Suite password. "
                + "Click the button below to choose a new one. This link expires in 30 minutes.</p>"
                + "<p style=\"text-align:center;margin:28px 0\">"
                + "<a href=\"" + resetUrl + "\" style=\"display:inline-block;background:#10b981;color:#fff;padding:12px 24px;"
                + "border-radius:8px;text-decoration:none;font-weight:600;font-size:14px\">Reset password</a></p>"
                + "<p style=\"color:#6b7280;font-size:12px;line-height:1.5\">If the button doesn't work, copy and paste this link:<br>"
                + "<span style=\"color:#10b981;word-break:break-all\">" + resetUrl + "</span></p>"
                + "<hr style=\"border:none;border-top:1px solid #e5e7eb;margin:24px 0\">"
                + "<p style=\"color:#9ca3af;font-size:12px\">If you didn't request this, you can safely ignore this email.</p>"
                + "</div></body></html>";
    }

    private static String safe(String s) {
        if (s == null) return "there";
        return s.replace("<", "&lt;").replace(">", "&gt;");
    }

    public boolean isEnabled() { return enabled && mailSender != null; }
}
