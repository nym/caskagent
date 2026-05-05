package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "location",
       uniqueConstraints = @UniqueConstraint(columnNames = {"warehouse_id", "rack", "row_idx", "col_idx"}))
public class Location {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @Column(nullable = false)
    private int rack;

    @Column(name = "row_idx", nullable = false)
    private int rowIdx;

    @Column(name = "col_idx", nullable = false)
    private int colIdx;

    @Column(name = "storage_type", nullable = false)
    private String storageType;

    @OneToOne
    @JoinColumn(name = "asset_id", unique = true)
    private Asset asset;

    protected Location() {}

    public Location(Warehouse warehouse, int rack, int rowIdx, int colIdx, String storageType, Asset asset) {
        this.warehouse = warehouse;
        this.rack = rack;
        this.rowIdx = rowIdx;
        this.colIdx = colIdx;
        this.storageType = storageType;
        this.asset = asset;
    }

    public Long getId() { return id; }
    public Warehouse getWarehouse() { return warehouse; }
    public int getRack() { return rack; }
    public int getRowIdx() { return rowIdx; }
    public int getColIdx() { return colIdx; }
    public String getStorageType() { return storageType; }
    public Asset getAsset() { return asset; }

    public void setAsset(Asset asset) { this.asset = asset; }
    public void setStorageType(String storageType) { this.storageType = storageType; }
}
