package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "asset_type_market_history")
public class AssetTypeMarketHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "asset_type_id", nullable = false)
    private AssetType assetType;

    @Column(name = "as_of", nullable = false)
    private LocalDate asOf;

    @Column(name = "price_index", nullable = false, precision = 12, scale = 4)
    private BigDecimal priceIndex;

    protected AssetTypeMarketHistory() {}

    public Long getId() { return id; }
    public AssetType getAssetType() { return assetType; }
    public LocalDate getAsOf() { return asOf; }
    public BigDecimal getPriceIndex() { return priceIndex; }
}
