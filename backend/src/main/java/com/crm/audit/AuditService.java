package com.crm.audit;

import com.crm.auth.AppUser;
import com.crm.auth.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository repo;
    private final AppUserRepository users;

    public void log(AuditLog.Action action, String entity, Long entityId, String message) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String username = auth != null ? String.valueOf(auth.getName()) : "system";
        Long userId = users.findByUsername(username).map(AppUser::getId).orElse(null);
        repo.save(AuditLog.builder()
                .userId(userId)
                .username(username == null ? "system" : username)
                .actionType(action)
                .entityName(entity)
                .entityId(entityId)
                .message(truncate(message, 500))
                .build());
    }

    private static String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
