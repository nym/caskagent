package com.caskagent.operation;

import com.caskagent.asset.AssetRepository;
import com.caskagent.issue.IssueDetectorService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.net.URI;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/assets/{assetId}")
public class OperationController {

    private static final Set<String> VALID_TYPES = Set.of(
        "fill", "disgorge", "sample", "regauge", "re_rack",
        "transfer", "service_out", "service_in", "bottle");

    private final OperationRepository ops;
    private final ProvenanceEventRepository provenance;
    private final AssetRepository assets;
    private final AngelsShareService angelsShare;
    private final IssueDetectorService issueDetector;

    public OperationController(OperationRepository ops, ProvenanceEventRepository provenance,
                               AssetRepository assets, AngelsShareService angelsShare,
                               IssueDetectorService issueDetector) {
        this.ops = ops;
        this.provenance = provenance;
        this.assets = assets;
        this.angelsShare = angelsShare;
        this.issueDetector = issueDetector;
    }

    @PostMapping("/operations")
    @Transactional
    public ResponseEntity<OperationView> create(@AuthenticationPrincipal Long userId,
                                                @PathVariable Long assetId,
                                                @Valid @RequestBody OperationRequest body) {
        if (!VALID_TYPES.contains(body.type())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "type must be one of " + VALID_TYPES);
        }
        var asset = assets.findById(assetId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!asset.getOwner().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        var payload = body.payload() != null ? new HashMap<>(body.payload()) : new HashMap<String, Object>();
        var op = ops.save(new Operation(asset, body.type(), payload));

        // Auto-provenance: 1:1 derived record in the same transaction.
        var summary = summarize(body.type(), payload);
        provenance.save(new ProvenanceEvent(op, asset, summary, op.getAt()));

        // Synchronous issue detectors fire after each regauge (TASK-007).
        if ("regauge".equals(body.type())) {
            issueDetector.onRegauge(asset, op);
        }

        return ResponseEntity.created(URI.create("/api/assets/" + assetId + "/operations/" + op.getId()))
            .body(OperationView.from(op));
    }

    @GetMapping("/provenance")
    public List<ProvenanceView> provenance(@PathVariable Long assetId) {
        if (!assets.existsById(assetId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return provenance.findByAssetIdOrderByAtAsc(assetId).stream()
            .map(ProvenanceView::from).toList();
    }

    @GetMapping("/operations")
    public List<OperationView> operations(@PathVariable Long assetId) {
        if (!assets.existsById(assetId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return ops.findByAssetIdOrderByAtAsc(assetId).stream()
            .map(OperationView::from).toList();
    }

    @GetMapping("/angels-share")
    public AngelsShareView angelsShare(@PathVariable Long assetId) {
        if (!assets.existsById(assetId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        var v = angelsShare.compute(assetId);
        return new AngelsShareView(v.cumulativePct(), v.lastRegaugeAt());
    }

    private static String summarize(String type, Map<String, Object> payload) {
        return switch (type) {
            case "fill"        -> "Fill: " + payload.getOrDefault("volume_litres", "?") + "L";
            case "disgorge"    -> "Disgorge: " + payload.getOrDefault("volume_litres", "?") + "L";
            case "sample"      -> "Sample drawn";
            case "regauge"     -> "Regauge: " + payload.getOrDefault("volume_litres", "?") + "L";
            case "re_rack"     -> "Re-racked to " + payload.getOrDefault("destination", "?");
            case "transfer"    -> "Transferred to warehouse " + payload.getOrDefault("to_warehouse_id", "?");
            case "service_out" -> "Off rack for service: " + payload.getOrDefault("reason", "service");
            case "service_in"  -> "Returned to rack";
            case "bottle"      -> "Bottled (terminal)";
            default            -> "Operation: " + type;
        };
    }

    public record OperationRequest(@NotBlank String type, Map<String, Object> payload) {}

    public record OperationView(Long id, Long assetId, String type, Map<String, Object> payload, OffsetDateTime at) {
        static OperationView from(Operation o) {
            return new OperationView(o.getId(), o.getAsset().getId(), o.getType(), o.getPayload(), o.getAt());
        }
    }

    public record ProvenanceView(Long id, Long operationId, String summary, OffsetDateTime at) {
        static ProvenanceView from(ProvenanceEvent p) {
            return new ProvenanceView(p.getId(), p.getOperation().getId(), p.getSummary(), p.getAt());
        }
    }

    public record AngelsShareView(BigDecimal cumulativePct, OffsetDateTime lastRegaugeAt) {}
}
