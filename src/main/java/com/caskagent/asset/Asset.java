package com.caskagent.asset;

import com.caskagent.identity.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "asset")
public class Asset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    @ManyToOne(optional = false)
    @JoinColumn(name = "asset_type_id", nullable = false)
    private AssetType assetType;

    @ManyToOne
    @JoinColumn(name = "distillery_id")
    private Distillery distillery;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(nullable = false)
    private String kind;

    @Column
    private Integer vintage;

    @Column(name = "fill_abv")
    private BigDecimal fillAbv;

    @Column(name = "original_volume_litres")
    private BigDecimal originalVolumeLitres;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String title;

    @Column
    private String poetry;

    @Column(name = "photo_url")
    private String photoUrl;

    @Column(name = "is_public", nullable = false)
    private boolean isPublic = false;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @ManyToMany
    @JoinTable(name = "asset_tag",
        joinColumns = @JoinColumn(name = "asset_id"),
        inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();

    @OneToOne(mappedBy = "asset")
    private Location location;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "documents", nullable = false, columnDefinition = "jsonb")
    private List<Map<String, String>> documents = new ArrayList<>();

    protected Asset() {}

    public Asset(AppUser owner, AssetType assetType, String kind, String slug, String title) {
        this.owner = owner;
        this.assetType = assetType;
        this.kind = kind;
        this.slug = slug;
        this.title = title;
    }

    public Long getId() { return id; }
    public AppUser getOwner() { return owner; }
    public AssetType getAssetType() { return assetType; }
    public String getKind() { return kind; }
    public String getSlug() { return slug; }
    public String getTitle() { return title; }
    public String getPoetry() { return poetry; }
    public String getPhotoUrl() { return photoUrl; }
    public boolean isPublic() { return isPublic; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public Set<Tag> getTags() { return tags; }
    public Location getLocation() { return location; }
    public List<Map<String, String>> getDocuments() { return documents; }
    public Distillery getDistillery() { return distillery; }
    public Customer getCustomer() { return customer; }
    public Integer getVintage() { return vintage; }
    public BigDecimal getFillAbv() { return fillAbv; }
    public BigDecimal getOriginalVolumeLitres() { return originalVolumeLitres; }

    public void setAssetType(AssetType assetType) { this.assetType = assetType; }
    public void setKind(String kind) { this.kind = kind; }
    public void setSlug(String slug) { this.slug = slug; }
    public void setTitle(String title) { this.title = title; }
    public void setPoetry(String poetry) { this.poetry = poetry; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public void setPublic(boolean isPublic) { this.isPublic = isPublic; }
    public void setTags(Set<Tag> tags) { this.tags = tags; }
    public void setDocuments(List<Map<String, String>> documents) {
        this.documents = documents != null ? documents : new ArrayList<>();
    }
    public void setDistillery(Distillery distillery) { this.distillery = distillery; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public void setVintage(Integer vintage) { this.vintage = vintage; }
    public void setFillAbv(BigDecimal fillAbv) { this.fillAbv = fillAbv; }
    public void setOriginalVolumeLitres(BigDecimal v) { this.originalVolumeLitres = v; }
}
