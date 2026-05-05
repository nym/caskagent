package com.caskagent.operation;

import com.caskagent.asset.Asset;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "operation")
public class Operation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @Column(nullable = false)
    private String type;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "payload", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> payload;

    @Column(name = "at", nullable = false)
    private OffsetDateTime at;

    protected Operation() {}

    public Operation(Asset asset, String type, Map<String, Object> payload) {
        this.asset = asset;
        this.type = type;
        this.payload = payload;
        this.at = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public Asset getAsset() { return asset; }
    public String getType() { return type; }
    public Map<String, Object> getPayload() { return payload; }
    public OffsetDateTime getAt() { return at; }
}
