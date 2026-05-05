package com.caskagent.issue;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.net.URI;
import java.util.List;
import java.util.Set;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/issue-types")
public class IssueTypeController {

    private static final Set<String> VALID_SEVERITIES = Set.of("low", "medium", "high");

    private final IssueTypeRepository repo;

    public IssueTypeController(IssueTypeRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<IssueTypeView> list() {
        return repo.findAll().stream().map(IssueTypeView::from).toList();
    }

    @GetMapping("/{id}")
    public IssueTypeView get(@PathVariable Long id) {
        return repo.findById(id).map(IssueTypeView::from)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    public ResponseEntity<IssueTypeView> create(@Valid @RequestBody IssueTypeRequest body) {
        validateSeverity(body.severity());
        if (repo.existsByName(body.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "issue type name already exists");
        }
        var saved = repo.save(new IssueType(body.name(), body.description(), body.severity()));
        return ResponseEntity.created(URI.create("/api/issue-types/" + saved.getId()))
            .body(IssueTypeView.from(saved));
    }

    @PutMapping("/{id}")
    public IssueTypeView update(@PathVariable Long id, @Valid @RequestBody IssueTypeRequest body) {
        validateSeverity(body.severity());
        var existing = repo.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!existing.getName().equals(body.name()) && repo.existsByName(body.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "issue type name already exists");
        }
        existing.setName(body.name());
        existing.setDescription(body.description());
        existing.setSeverity(body.severity());
        return IssueTypeView.from(repo.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private static void validateSeverity(String severity) {
        if (!VALID_SEVERITIES.contains(severity)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "severity must be one of " + VALID_SEVERITIES);
        }
    }

    public record IssueTypeRequest(
            @NotBlank @Pattern(regexp = "^[A-Za-z0-9_\\-]+$") String name,
            String description,
            @NotBlank String severity) {}

    public record IssueTypeView(Long id, String name, String description, String severity) {
        static IssueTypeView from(IssueType t) {
            return new IssueTypeView(t.getId(), t.getName(), t.getDescription(), t.getSeverity());
        }
    }
}
