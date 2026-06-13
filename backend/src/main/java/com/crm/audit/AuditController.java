package com.crm.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
public class AuditController {

    private final AuditLogRepository repo;

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false) String user,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String entity,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        AuditLog.Action a = null;
        if (action != null && !action.isBlank()) {
            try { a = AuditLog.Action.valueOf(action.toUpperCase()); }
            catch (IllegalArgumentException ignored) { /* leave null */ }
        }
        Instant fromI = parseDay(from, false);
        Instant toI = parseDay(to, true);

        Page<AuditLog> result = repo.search(
                (user == null || user.isBlank()) ? null : user,
                a,
                (entity == null || entity.isBlank()) ? null : entity,
                fromI, toI,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 500))
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("items", result.getContent());
        out.put("total", result.getTotalElements());
        out.put("page", result.getNumber());
        out.put("size", result.getSize());
        return out;
    }

    private Instant parseDay(String iso, boolean exclusiveEnd) {
        if (iso == null || iso.isBlank()) return null;
        LocalDate d = LocalDate.parse(iso);
        LocalDate use = exclusiveEnd ? d.plusDays(1) : d;
        return use.atStartOfDay(ZoneId.systemDefault()).toInstant();
    }
}
