package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "asset_type")
public class AssetType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false)
    private String kind;

    protected AssetType() {}

    public AssetType(String name, String kind) {
        this.name = name;
        this.kind = kind;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getKind() { return kind; }
}
