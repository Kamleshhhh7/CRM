package com.crm.settings;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SettingsController {

    private final SettingsRepository repo;

    @GetMapping
    public Settings get() {
        return repo.findById(1L).orElseGet(() -> repo.save(Settings.builder().id(1L).build()));
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Settings update(@RequestBody Settings body) {
        Settings s = get();
        s.setCompanyName(body.getCompanyName());
        s.setCurrencyCode(body.getCurrencyCode());
        s.setCurrencySymbol(body.getCurrencySymbol());
        s.setDefaultReorderLevel(body.getDefaultReorderLevel());
        s.setTaxRate(body.getTaxRate());
        s.setAddress(body.getAddress());
        s.setContactEmail(body.getContactEmail());
        return repo.save(s);
    }
}
