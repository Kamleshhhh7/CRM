package com.crm.task;

import com.crm.audit.AuditLog;
import com.crm.audit.AuditService;
import com.crm.customer.CustomerRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskRepository repo;
    private final CustomerRepository customerRepo;
    private final AuditService audit;

    @GetMapping
    public List<TaskItem> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) String type
    ) {
        return repo.search(parseStatus(status), customerId, parseType(type));
    }

    @GetMapping("/overdue")
    public List<TaskItem> overdue() {
        return repo.findOverdueOrDueToday(LocalDate.now());
    }

    @GetMapping("/{id}")
    public TaskItem get(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Task " + id));
    }

    @PostMapping
    public TaskItem create(@Valid @RequestBody TaskItem body) {
        body.setId(null);
        if (body.getCustomerId() != null && !customerRepo.existsById(body.getCustomerId())) {
            throw new IllegalArgumentException("Customer does not exist");
        }
        if (body.getStatus() == null) body.setStatus(TaskItem.Status.PENDING);
        if (body.getType() == null) body.setType(TaskItem.Type.OTHER);
        body.setCreatedAt(Instant.now());
        body.setCompletedAt(body.getStatus() == TaskItem.Status.COMPLETED ? Instant.now() : null);
        TaskItem saved = repo.save(body);
        audit.log(AuditLog.Action.CREATE, "Task", saved.getId(),
                "Created " + saved.getType() + " task: " + saved.getTitle());
        return saved;
    }

    @PutMapping("/{id}")
    public TaskItem update(@PathVariable Long id, @Valid @RequestBody TaskItem body) {
        TaskItem t = get(id);
        if (body.getCustomerId() != null && !customerRepo.existsById(body.getCustomerId())) {
            throw new IllegalArgumentException("Customer does not exist");
        }
        t.setCustomerId(body.getCustomerId());
        t.setTitle(body.getTitle());
        t.setType(body.getType() == null ? t.getType() : body.getType());
        t.setDueDate(body.getDueDate());
        t.setNotes(body.getNotes());
        t.setAssignedTo(body.getAssignedTo());

        if (body.getStatus() != null && body.getStatus() != t.getStatus()) {
            t.setStatus(body.getStatus());
            t.setCompletedAt(body.getStatus() == TaskItem.Status.COMPLETED ? Instant.now() : null);
        }
        TaskItem saved = repo.save(t);
        audit.log(AuditLog.Action.UPDATE, "Task", saved.getId(),
                "Updated task: " + saved.getTitle() + " [" + saved.getStatus() + "]");
        return saved;
    }

    @PatchMapping("/{id}/status")
    public TaskItem toggle(@PathVariable Long id, @RequestBody Map<String, String> body) {
        TaskItem t = get(id);
        TaskItem.Status next = parseStatus(body.get("status"));
        if (next == null) {
            next = t.getStatus() == TaskItem.Status.PENDING ? TaskItem.Status.COMPLETED : TaskItem.Status.PENDING;
        }
        t.setStatus(next);
        t.setCompletedAt(next == TaskItem.Status.COMPLETED ? Instant.now() : null);
        TaskItem saved = repo.save(t);
        audit.log(AuditLog.Action.UPDATE, "Task", saved.getId(),
                "Marked task " + saved.getId() + " as " + next);
        return saved;
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        TaskItem t = repo.findById(id).orElseThrow(() -> new EntityNotFoundException("Task " + id));
        repo.deleteById(id);
        audit.log(AuditLog.Action.DELETE, "Task", id, "Deleted task: " + t.getTitle());
    }

    private TaskItem.Status parseStatus(String s) {
        if (s == null || s.isBlank()) return null;
        try { return TaskItem.Status.valueOf(s.toUpperCase()); }
        catch (IllegalArgumentException ex) { return null; }
    }

    private TaskItem.Type parseType(String s) {
        if (s == null || s.isBlank()) return null;
        try { return TaskItem.Type.valueOf(s.toUpperCase()); }
        catch (IllegalArgumentException ex) { return null; }
    }
}
