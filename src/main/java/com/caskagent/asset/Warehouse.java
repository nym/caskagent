package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "warehouse")
public class Warehouse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column private String tagline;
    @Column private String description;

    @Column(name = "area_sqft")
    private Integer areaSqft;

    @Column(name = "capacity_casks")
    private Integer capacityCasks;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "storage_types", columnDefinition = "jsonb")
    private List<String> storageTypes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "storage_mix", columnDefinition = "jsonb")
    private Map<String, BigDecimal> storageMix;

    protected Warehouse() {}

    public Warehouse(String name) {
        this.name = name;
    }

    public Warehouse(String name, String tagline, String description,
                     Integer areaSqft, Integer capacityCasks,
                     List<String> storageTypes, Map<String, BigDecimal> storageMix) {
        this.name = name;
        this.tagline = tagline;
        this.description = description;
        this.areaSqft = areaSqft;
        this.capacityCasks = capacityCasks;
        this.storageTypes = storageTypes;
        this.storageMix = storageMix;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getTagline() { return tagline; }
    public String getDescription() { return description; }
    public Integer getAreaSqft() { return areaSqft; }
    public Integer getCapacityCasks() { return capacityCasks; }
    public List<String> getStorageTypes() { return storageTypes; }
    public Map<String, BigDecimal> getStorageMix() { return storageMix; }
}
