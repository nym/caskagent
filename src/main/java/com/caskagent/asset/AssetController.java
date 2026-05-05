package com.caskagent.asset;

import com.caskagent.identity.AppUserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.net.URI;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AssetController {

    private static final Set<String> VALID_KINDS = Set.of("whisky", "rum");
    private static final Set<String> VALID_STORAGE_TYPES = Set.of("racked", "palletized", "dunnage");

    private static final int DEFAULT_LIMIT = 200;
    private static final int MAX_LIMIT = 100_000;

    private final AssetRepository assets;
    private final AssetTypeRepository assetTypes;
    private final TagRepository tags;
    private final AppUserRepository users;
    private final DistilleryRepository distilleries;
    private final CustomerRepository customers;

    public AssetController(AssetRepository assets, AssetTypeRepository assetTypes,
                           TagRepository tags, AppUserRepository users,
                           DistilleryRepository distilleries, CustomerRepository customers) {
        this.assets = assets;
        this.assetTypes = assetTypes;
        this.tags = tags;
        this.users = users;
        this.distilleries = distilleries;
        this.customers = customers;
    }

    @GetMapping("/assets")
    public List<AssetView> list(@RequestParam(required = false) String tag,
                                @RequestParam(name = "warehouse_id", required = false) Long warehouseId,
                                @RequestParam(required = false) Integer limit,
                                @RequestParam(required = false) Integer offset) {
        return paged(tag, warehouseId, limit, offset);
    }

    @GetMapping("/assets/{id}")
    public AssetView get(@PathVariable Long id) {
        return assets.findById(id).map(AssetView::from)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/warehouses/{warehouseId}/assets")
    public List<AssetView> byWarehouse(@PathVariable Long warehouseId,
                                       @RequestParam(required = false) Integer limit,
                                       @RequestParam(required = false) Integer offset,
                                       @RequestParam(required = false) String kind,
                                       @RequestParam(required = false) String slug,
                                       @RequestParam(required = false) String distillery,
                                       @RequestParam(required = false) String region,
                                       @RequestParam(name = "is_public", required = false) Boolean isPublic,
                                       @RequestParam(name = "storage_type", required = false) String storageType) {
        if (kind == null && slug == null && distillery == null && region == null && isPublic == null && storageType == null) {
            return paged(null, warehouseId, limit, offset);
        }
        int from = Math.max(0, offset == null ? 0 : offset);
        int cap  = Math.min(MAX_LIMIT, limit == null ? DEFAULT_LIMIT : Math.max(1, limit));
        return assets.filterPaged(warehouseId, normalizeKind(kind), nullIfBlank(slug),
                                  nullIfBlank(distillery), nullIfBlank(region), isPublic,
                                  normalizeStorageType(storageType),
                                  cap, from)
            .stream().map(AssetView::from).toList();
    }

    @GetMapping("/warehouses/{warehouseId}/assets/count")
    public Map<String, Long> countByWarehouse(@PathVariable Long warehouseId,
                                              @RequestParam(required = false) String kind,
                                              @RequestParam(required = false) String slug,
                                              @RequestParam(required = false) String distillery,
                                              @RequestParam(required = false) String region,
                                              @RequestParam(name = "is_public", required = false) Boolean isPublic,
                                              @RequestParam(name = "storage_type", required = false) String storageType) {
        long total = assets.filterCount(warehouseId, normalizeKind(kind), nullIfBlank(slug),
                                        nullIfBlank(distillery), nullIfBlank(region), isPublic,
                                        normalizeStorageType(storageType));
        return Map.of("total", total);
    }

    private static String nullIfBlank(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private static String normalizeKind(String s) {
        if (s == null || s.isBlank()) return null;
        var k = s.trim().toLowerCase();
        return VALID_KINDS.contains(k) ? k : null;
    }

    private static String normalizeStorageType(String s) {
        if (s == null || s.isBlank()) return null;
        var k = s.trim().toLowerCase();
        return VALID_STORAGE_TYPES.contains(k) ? k : null;
    }

    private List<AssetView> paged(String tag, Long warehouseId, Integer limit, Integer offset) {
        int from = Math.max(0, offset == null ? 0 : offset);
        int cap  = Math.min(MAX_LIMIT, limit == null ? DEFAULT_LIMIT : Math.max(1, limit));
        return assets.searchPaged(tag, warehouseId, cap, from).stream()
            .map(AssetView::from).toList();
    }

    @PostMapping("/assets")
    public ResponseEntity<AssetView> create(@AuthenticationPrincipal Long userId,
                                            @Valid @RequestBody AssetRequest body) {
        validateKind(body.kind());
        if (assets.existsBySlug(body.slug())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "asset slug already exists");
        }
        var owner = users.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        var assetType = assetTypes.findById(body.assetTypeId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "unknown asset_type_id"));

        var asset = new Asset(owner, assetType, body.kind(), body.slug(), body.title());
        asset.setPoetry(body.poetry());
        asset.setPhotoUrl(body.photoUrl());
        asset.setPublic(body.isPublic() != null && body.isPublic());
        asset.setTags(resolveTags(body.tags()));
        asset.setDocuments(body.documents() != null ? body.documents() : new ArrayList<>());
        applyEnrichment(asset, body);

        var saved = assets.save(asset);
        return ResponseEntity.created(URI.create("/api/assets/" + saved.getId()))
            .body(AssetView.from(saved));
    }

    @PutMapping("/assets/{id}")
    public AssetView update(@AuthenticationPrincipal Long userId,
                            @PathVariable Long id,
                            @Valid @RequestBody AssetRequest body) {
        validateKind(body.kind());
        var asset = assets.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!asset.getOwner().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if (!asset.getSlug().equals(body.slug()) && assets.existsBySlug(body.slug())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "asset slug already exists");
        }
        var assetType = assetTypes.findById(body.assetTypeId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "unknown asset_type_id"));

        asset.setAssetType(assetType);
        asset.setKind(body.kind());
        asset.setSlug(body.slug());
        asset.setTitle(body.title());
        asset.setPoetry(body.poetry());
        asset.setPhotoUrl(body.photoUrl());
        asset.setPublic(body.isPublic() != null && body.isPublic());
        asset.setTags(resolveTags(body.tags()));
        asset.setDocuments(body.documents() != null ? body.documents() : new ArrayList<>());
        applyEnrichment(asset, body);

        return AssetView.from(assets.save(asset));
    }

    private void applyEnrichment(Asset asset, AssetRequest body) {
        if (body.distilleryId() != null) {
            asset.setDistillery(distilleries.findById(body.distilleryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "unknown distillery_id")));
        }
        if (body.customerId() != null) {
            asset.setCustomer(customers.findById(body.customerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "unknown customer_id")));
        }
        asset.setVintage(body.vintage());
        asset.setFillAbv(body.fillAbv());
        asset.setOriginalVolumeLitres(body.originalVolumeLitres());
    }

    private Set<Tag> resolveTags(List<String> names) {
        if (names == null || names.isEmpty()) return new HashSet<>();
        var resolved = new HashSet<Tag>();
        for (var name : names) {
            resolved.add(tags.findByName(name).orElseGet(() -> tags.save(new Tag(name))));
        }
        return resolved;
    }

    private static void validateKind(String kind) {
        if (!VALID_KINDS.contains(kind)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "kind must be one of " + VALID_KINDS);
        }
    }

    public record AssetRequest(
            @NotBlank String kind,
            Long assetTypeId,
            @NotBlank @Pattern(regexp = "^[a-z0-9-]+$") String slug,
            @NotBlank String title,
            String poetry,
            String photoUrl,
            Boolean isPublic,
            List<String> tags,
            List<Map<String, String>> documents,
            Long distilleryId,
            Long customerId,
            Integer vintage,
            BigDecimal fillAbv,
            BigDecimal originalVolumeLitres) {

        public AssetRequest(String kind, Long assetTypeId, String slug, String title,
                            String poetry, String photoUrl, Boolean isPublic,
                            List<String> tags, List<Map<String, String>> documents) {
            this(kind, assetTypeId, slug, title, poetry, photoUrl, isPublic, tags, documents,
                 null, null, null, null, null);
        }
    }

    public record DistilleryView(Long id, String name, String regionName, String country) {
        static DistilleryView from(Distillery d) {
            if (d == null) return null;
            var r = d.getRegion();
            return new DistilleryView(d.getId(), d.getName(),
                r != null ? r.getName() : null,
                r != null ? r.getCountry() : null);
        }
    }

    public record CustomerView(Long id, String displayName, Long organizationId, String organizationName) {
        static CustomerView from(Customer c) {
            if (c == null) return null;
            var o = c.getOrganization();
            return new CustomerView(c.getId(), c.getDisplayName(),
                o != null ? o.getId() : null,
                o != null ? o.getName() : null);
        }
    }

    public record AssetView(
            Long id,
            Long ownerId,
            Long assetTypeId,
            String kind,
            String slug,
            String title,
            String poetry,
            String photoUrl,
            boolean isPublic,
            List<String> tags,
            List<Map<String, String>> documents,
            Long warehouseId,
            Integer rack,
            Integer rowIdx,
            Integer colIdx,
            String storageType,
            DistilleryView distillery,
            CustomerView customer,
            Integer vintage,
            BigDecimal fillAbv,
            BigDecimal originalVolumeLitres) {

        static AssetView from(Asset a) {
            var loc = a.getLocation();
            return new AssetView(
                a.getId(),
                a.getOwner().getId(),
                a.getAssetType().getId(),
                a.getKind(),
                a.getSlug(),
                a.getTitle(),
                a.getPoetry(),
                a.getPhotoUrl(),
                a.isPublic(),
                a.getTags().stream().map(Tag::getName).sorted().toList(),
                a.getDocuments() != null ? a.getDocuments() : List.of(),
                loc != null ? loc.getWarehouse().getId() : null,
                loc != null ? loc.getRack() : null,
                loc != null ? loc.getRowIdx() : null,
                loc != null ? loc.getColIdx() : null,
                loc != null ? loc.getStorageType() : null,
                DistilleryView.from(a.getDistillery()),
                CustomerView.from(a.getCustomer()),
                a.getVintage(),
                a.getFillAbv(),
                a.getOriginalVolumeLitres());
        }
    }
}
