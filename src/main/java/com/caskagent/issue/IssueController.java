package com.caskagent.issue;

import com.caskagent.asset.AssetRepository;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/assets/{assetId}/issues")
public class IssueController {

    private final IssueDetectorService detector;
    private final AssetRepository assets;

    public IssueController(IssueDetectorService detector, AssetRepository assets) {
        this.detector = detector;
        this.assets = assets;
    }

    @GetMapping
    public List<IssueView> list(@PathVariable Long assetId) {
        if (!assets.existsById(assetId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return detector.forAsset(assetId).stream().map(IssueView::from).toList();
    }

    public record IssueView(Long id, String type, String severity, String detail,
                            OffsetDateTime raisedAt, OffsetDateTime resolvedAt) {
        static IssueView from(Issue i) {
            return new IssueView(i.getId(),
                i.getIssueType().getName(),
                i.getIssueType().getSeverity(),
                i.getDetail(),
                i.getRaisedAt(),
                i.getResolvedAt());
        }
    }
}
