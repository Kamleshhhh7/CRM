package com.crm.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("""
            select a from AuditLog a
            where (:username is null or lower(a.username) = lower(:username))
              and (:action is null or a.actionType = :action)
              and (:entity is null or lower(a.entityName) = lower(:entity))
              and (:from is null or a.createdAt >= :from)
              and (:to is null or a.createdAt < :to)
            order by a.createdAt desc, a.id desc
            """)
    Page<AuditLog> search(@Param("username") String username,
                          @Param("action") AuditLog.Action action,
                          @Param("entity") String entity,
                          @Param("from") Instant from,
                          @Param("to") Instant to,
                          Pageable pageable);
}
