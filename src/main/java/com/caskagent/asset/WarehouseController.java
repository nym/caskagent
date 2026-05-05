package com.caskagent.asset;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class WarehouseController {

    private final WarehouseRepository warehouses;
    private final LocationRepository locations;

    public WarehouseController(WarehouseRepository warehouses, LocationRepository locations) {
        this.warehouses = warehouses;
        this.locations = locations;
    }

    /**
     * Marketing-list endpoint: only returns warehouses with marketing data
     * (capacity_casks set). Bulk demo-data warehouses without marketing fields
     * are deliberately excluded so the frontend "About our warehouses" UI gets
     * a clean list with no broken occupancy math.
     */
    @GetMapping("/warehouses")
    public List<WarehouseView> list() {
        return warehouses.findAll().stream()
            .filter(w -> w.getCapacityCasks() != null)
            .map(w -> WarehouseView.from(w, locations.countByWarehouseId(w.getId())))
            .toList();
    }

    @GetMapping("/warehouses/{id}")
    public WarehouseView get(@PathVariable Long id) {
        var w = warehouses.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return WarehouseView.from(w, locations.countByWarehouseId(id));
    }

    /**
     * Aggregate cask counts split between the marketing ("demo") warehouses
     * shown in /api/warehouses and the bulk archive warehouses excluded from
     * that list. Used by the home and warehouses pages to surface the
     * off-site holdings without lifting the marketing-data filter.
     */
    @GetMapping("/warehouses/totals")
    public WarehouseTotals totals() {
        long demo = warehouses.findAll().stream()
            .filter(w -> w.getCapacityCasks() != null)
            .mapToLong(w -> locations.countByWarehouseId(w.getId()))
            .sum();
        long all = locations.count();
        return new WarehouseTotals(demo, all - demo, all);
    }

    public record WarehouseTotals(long demo, long offSite, long all) {}

    public record WarehouseView(
        Long id,
        String name,
        String tagline,
        String description,
        Integer areaSqft,
        Integer capacityCasks,
        Long currentCaskCount,
        List<String> storageTypes,
        Map<String, BigDecimal> storageMix
    ) {
        static WarehouseView from(Warehouse w, long count) {
            return new WarehouseView(
                w.getId(), w.getName(), w.getTagline(), w.getDescription(),
                w.getAreaSqft(), w.getCapacityCasks(), count,
                w.getStorageTypes(), w.getStorageMix()
            );
        }
    }
}
