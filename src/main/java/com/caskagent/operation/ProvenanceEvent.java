package com.caskagent.operation;

import com.caskagent.asset.Asset;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "provenance_event")
public class ProvenanceEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "operation_id", nullable = false, unique = true)
    private Operation operation;

    @ManyToOne(optional = false)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @Column(nullable = false)
    private String summary;

    @Column(name = "at", nullable = false)
    private OffsetDateTime at;

    protected ProvenanceEvent() {}

    public ProvenanceEvent(Operation operation, Asset asset, String summary, OffsetDateTime at) {
        this.operation = operation;
        this.asset = asset;
        this.summary = summary;
        this.at = at;
    }

    public Long getId() { return id; }
    public Operation getOperation() { return operation; }
    public Asset getAsset() { return asset; }
    public String getSummary() { return summary; }
    public OffsetDateTime getAt() { return at; }
}
