package com.caskagent.issue;

import com.caskagent.asset.Asset;
import com.caskagent.operation.Operation;
import com.caskagent.operation.OperationRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * Built-in synchronous detectors for {@code LPA_drop} and {@code bulk_drop} issues.
 * Invoked after each {@code regauge} operation write (TASK-007). User-defined issue
 * types (TASK-001) are flagged manually elsewhere — this service does not touch them.
 */
@Service
public class IssueDetectorService {

    static final BigDecimal BULK_DROP_THRESHOLD_PCT = new BigDecimal("5");
    static final BigDecimal LPA_DROP_THRESHOLD_PCT = new BigDecimal("2");

    private final OperationRepository ops;
    private final IssueRepository issues;
    private final IssueTypeRepository issueTypes;

    public IssueDetectorService(OperationRepository ops, IssueRepository issues,
                                IssueTypeRepository issueTypes) {
        this.ops = ops;
        this.issues = issues;
        this.issueTypes = issueTypes;
    }

    /** Runs synchronously inside the operation-create transaction. */
    public void onRegauge(Asset asset, Operation regauge) {
        var fill = ops.findFirstByAssetIdAndTypeOrderByAtAsc(asset.getId(), "fill").orElse(null);
        if (fill == null) return;

        BigDecimal fillVol = number(fill.getPayload(), "volume_litres");
        BigDecimal regaugeVol = number(regauge.getPayload(), "volume_litres");
        if (fillVol == null || fillVol.signum() == 0 || regaugeVol == null) return;

        BigDecimal volDropPct = fillVol.subtract(regaugeVol)
            .multiply(BigDecimal.valueOf(100))
            .divide(fillVol, 4, RoundingMode.HALF_UP);

        if (volDropPct.compareTo(BULK_DROP_THRESHOLD_PCT) > 0) {
            raise(asset, "bulk_drop",
                "Volume dropped %s%% since fill (threshold %s%%)"
                    .formatted(volDropPct.toPlainString(), BULK_DROP_THRESHOLD_PCT.toPlainString()));
        }

        BigDecimal fillAbv = number(fill.getPayload(), "abv");
        BigDecimal regaugeAbv = number(regauge.getPayload(), "abv");
        if (fillAbv == null || regaugeAbv == null) return;

        BigDecimal fillLpa = fillVol.multiply(fillAbv).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP);
        BigDecimal regaugeLpa = regaugeVol.multiply(regaugeAbv).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP);
        if (fillLpa.signum() == 0) return;

        BigDecimal lpaDropPct = fillLpa.subtract(regaugeLpa)
            .multiply(BigDecimal.valueOf(100))
            .divide(fillLpa, 4, RoundingMode.HALF_UP);

        if (lpaDropPct.compareTo(LPA_DROP_THRESHOLD_PCT) > 0) {
            raise(asset, "LPA_drop",
                "LPA dropped %s%% since fill (threshold %s%%)"
                    .formatted(lpaDropPct.toPlainString(), LPA_DROP_THRESHOLD_PCT.toPlainString()));
        }
    }

    private void raise(Asset asset, String typeName, String detail) {
        // Dedup: don't pile up duplicate open issues of the same type on every regauge.
        // Once raised, an issue stays open until resolved_at is set elsewhere.
        if (issues.existsByAssetIdAndIssueTypeNameAndResolvedAtIsNull(asset.getId(), typeName)) {
            return;
        }
        var type = issueTypes.findByName(typeName).orElse(null);
        if (type == null) return; // seed missing; fail soft
        issues.save(new Issue(asset, type, detail));
    }

    private static BigDecimal number(Map<String, Object> payload, String key) {
        if (payload == null) return null;
        Object raw = payload.get(key);
        if (raw == null) return null;
        if (raw instanceof Number n) return new BigDecimal(n.toString());
        if (raw instanceof String s) {
            try { return new BigDecimal(s); } catch (NumberFormatException e) { return null; }
        }
        return null;
    }

    public List<Issue> forAsset(Long assetId) {
        return issues.findByAssetIdOrderByRaisedAtDesc(assetId);
    }
}
