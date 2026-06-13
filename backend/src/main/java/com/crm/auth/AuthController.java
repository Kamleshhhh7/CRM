package com.crm.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AppUserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final MailService mail;
    private static final SecureRandom RANDOM = new SecureRandom();

    @Value("${app.frontend.base-url:http://localhost:5173}")
    private String frontendBaseUrl;

    @Value("${app.reset-token.ttl-minutes:30}")
    private long resetTtlMinutes;

    @Data
    public static class LoginRequest {
        @NotBlank private String username;
        @NotBlank private String password;
    }

    @Data
    public static class RegisterRequest {
        @NotBlank private String username;
        @NotBlank private String password;
        private String name;
        @Email private String email;
    }

    @Data
    public static class ForgotPasswordRequest {
        @NotBlank @Email private String email;
    }

    @Data
    public static class ResetPasswordRequest {
        @NotBlank private String token;
        @NotBlank @Size(min = 6) private String password;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        var user = users.findByUsername(req.getUsername()).orElse(null);
        if (user == null || !encoder.matches(req.getPassword(), user.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid username or password"));
        }
        return ResponseEntity.ok(Map.of(
                "token", jwt.issue(user),
                "user", publicView(user)
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        if (users.existsByUsername(req.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username already exists"));
        }
        if (req.getEmail() != null && !req.getEmail().isBlank() && users.existsByEmail(req.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already in use"));
        }
        var user = AppUser.builder()
                .username(req.getUsername())
                .password(encoder.encode(req.getPassword()))
                .name(req.getName() == null || req.getName().isBlank() ? req.getUsername() : req.getName())
                .email(req.getEmail() == null || req.getEmail().isBlank() ? null : req.getEmail())
                .role("ADMIN")
                .build();
        users.save(user);
        return ResponseEntity.ok(Map.of(
                "token", jwt.issue(user),
                "user", publicView(user)
        ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        Map<String, Object> ok = Map.of(
                "message", "If that email is registered, a reset link has been sent.",
                "mailEnabled", mail.isEnabled()
        );
        users.findByEmail(req.getEmail()).ifPresent(user -> {
            String token = generateToken();
            tokens.save(PasswordResetToken.builder()
                    .token(token)
                    .userId(user.getId())
                    .expiresAt(Instant.now().plus(resetTtlMinutes, ChronoUnit.MINUTES))
                    .build());
            String resetUrl = frontendBaseUrl.replaceAll("/+$", "") + "/reset-password?token=" + token;
            mail.sendPasswordReset(user.getEmail(), user.getName(), resetUrl);
        });
        return ResponseEntity.ok(ok);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        var opt = tokens.findByToken(req.getToken());
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired reset link"));
        }
        var prt = opt.get();
        if (prt.getUsedAt() != null) {
            return ResponseEntity.badRequest().body(Map.of("message", "This reset link has already been used"));
        }
        if (prt.getExpiresAt().isBefore(Instant.now())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Reset link has expired — please request a new one"));
        }
        var user = users.findById(prt.getUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid reset link"));
        }
        user.setPassword(encoder.encode(req.getPassword()));
        users.save(user);
        prt.setUsedAt(Instant.now());
        tokens.save(prt);
        return ResponseEntity.ok(Map.of("message", "Password updated. You can now sign in."));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        if (auth == null) return ResponseEntity.status(401).build();
        var user = users.findByUsername(auth.getName()).orElse(null);
        if (user == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(publicView(user));
    }

    private Map<String, Object> publicView(AppUser u) {
        Map<String, Object> m = new java.util.HashMap<>();
        m.put("id", u.getId());
        m.put("username", u.getUsername());
        m.put("name", u.getName() == null ? u.getUsername() : u.getName());
        m.put("email", u.getEmail());
        m.put("role", u.getRole());
        return m;
    }

    private static String generateToken() {
        byte[] buf = new byte[32];
        RANDOM.nextBytes(buf);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
    }
}
