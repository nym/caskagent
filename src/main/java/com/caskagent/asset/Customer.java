package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "customer")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "org_id", nullable = false)
    private Organization organization;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column
    private String email;

    @Column
    private String country;

    @Column
    private String language;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected Customer() {}

    public Customer(Organization organization, String displayName, String email,
                    String country, String language) {
        this.organization = organization;
        this.displayName = displayName;
        this.email = email;
        this.country = country;
        this.language = language;
    }

    public Long getId() { return id; }
    public Organization getOrganization() { return organization; }
    public String getDisplayName() { return displayName; }
    public String getEmail() { return email; }
    public String getCountry() { return country; }
    public String getLanguage() { return language; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
