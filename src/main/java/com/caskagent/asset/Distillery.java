package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "distillery")
public class Distillery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "region_id", nullable = false)
    private Region region;

    @Column(nullable = false, unique = true)
    private String name;

    @Column
    private Integer established;

    @Column
    private String description;

    protected Distillery() {}

    public Distillery(Region region, String name, Integer established, String description) {
        this.region = region;
        this.name = name;
        this.established = established;
        this.description = description;
    }

    public Long getId() { return id; }
    public Region getRegion() { return region; }
    public String getName() { return name; }
    public Integer getEstablished() { return established; }
    public String getDescription() { return description; }
}
