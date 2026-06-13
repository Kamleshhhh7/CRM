package com.crm.customfield;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/custom-fields")
@RequiredArgsConstructor
public class CustomFieldController {

    private static final List<String> VALID_MODULES = List.of("product", "customer", "sale", "purchase");

    private final CustomFieldRepository repo;

    @GetMapping
    public List<CustomField> list(@RequestParam(required = false) String module) {
        if (module == null || module.isBlank()) {
            return repo.findAll(Sort.by("module", "position", "id"));
        }
        return repo.findByModuleOrderByPositionAscIdAsc(module);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public CustomField create(@Valid @RequestBody CustomField body) {
        validate(body);
        body.setId(null);
        body.setFieldKey(slugify(body.getLabel()));
        return repo.save(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public CustomField update(@PathVariable Long id, @Valid @RequestBody CustomField body) {
        CustomField existing = repo.findById(id).orElseThrow(() -> new EntityNotFoundException("CustomField " + id));
        validate(body);
        existing.setLabel(body.getLabel());
        existing.setFieldKey(slugify(body.getLabel()));
        existing.setFieldType(body.getFieldType());
        existing.setFormula(body.getFormula());
        existing.setPosition(body.getPosition() == null ? 0 : body.getPosition());
        return repo.save(existing);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        if (!repo.existsById(id)) throw new EntityNotFoundException("CustomField " + id);
        repo.deleteById(id);
    }

    private void validate(CustomField f) {
        if (f.getModule() == null || !VALID_MODULES.contains(f.getModule())) {
            throw new IllegalArgumentException("module must be one of " + VALID_MODULES);
        }
        if (f.getLabel() == null || f.getLabel().isBlank()) {
            throw new IllegalArgumentException("label is required");
        }
        if (f.getFieldType() == CustomField.FieldType.FORMULA
                && (f.getFormula() == null || f.getFormula().isBlank())) {
            throw new IllegalArgumentException("formula is required for FORMULA fields");
        }
    }

    private String slugify(String s) {
        String base = s.trim().toLowerCase().replaceAll("[^a-z0-9]+", "_").replaceAll("^_|_$", "");
        return base.isBlank() ? "field" : base;
    }
}
