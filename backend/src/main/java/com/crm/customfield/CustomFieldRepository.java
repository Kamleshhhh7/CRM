package com.crm.customfield;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomFieldRepository extends JpaRepository<CustomField, Long> {
    List<CustomField> findByModuleOrderByPositionAscIdAsc(String module);
}
