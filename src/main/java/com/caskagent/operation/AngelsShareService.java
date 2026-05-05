package com.caskagent.operation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * Angels' share is derived per DOMAIN.md / TASK-002: cumulative volume loss
 * computed from the first fill operation versus the latest regauge operation.
 * Never stored.
 */
@Service
public class AngelsShareService {

    private final OperationRepository ops;

    public AngelsShareService(OperationRepository ops) {
        this.ops = ops;
    }

    public AngelsShare compute(Long assetId) {
        var fill = ops.findFirstByAssetIdAndTypeOrderByAtAsc(assetId, "fill").orElse(null);
        var regauge = ops.findFirstByAssetIdAndTypeOrderByAtDesc(assetId, "regauge").orElse(null);

        if (fill == null) {
            return new AngelsShare(null, null);
        }
        BigDecimal initialLitres = number(fill.getPayload(), "volume_litres");
        if (initialLitres == null || initialLitres.signum() == 0) {
            return new AngelsShare(null, null);
        }
        if (regauge == null) {
            return new AngelsShare(BigDecimal.ZERO, null);
        }
        BigDecimal current = number(regauge.getPayload(), "volume_litres");
        if (current == null) {
            return new AngelsShare(null, regauge.getAt());
        }
        BigDecimal pct = initialLitres.subtract(current)
            .multiply(BigDecimal.valueOf(100))
            .divide(initialLitres, 4, RoundingMode.HALF_UP);
        return new AngelsShare(pct, regauge.getAt());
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

    public record AngelsShare(BigDecimal cumulativePct, OffsetDateTime lastRegaugeAt) {}
}
