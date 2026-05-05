package com.caskagent.issue;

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

@Entity
@Table(name = "issue")
public class Issue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @ManyToOne(optional = false)
    @JoinColumn(name = "issue_type_id", nullable = false)
    private IssueType issueType;

    @Column
    private String detail;

    @Column(name = "raised_at", nullable = false)
    private OffsetDateTime raisedAt;

    @Column(name = "resolved_at")
    private OffsetDateTime resolvedAt;

    protected Issue() {}

    public Issue(Asset asset, IssueType issueType, String detail) {
        this.asset = asset;
        this.issueType = issueType;
        this.detail = detail;
        this.raisedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public Asset getAsset() { return asset; }
    public IssueType getIssueType() { return issueType; }
    public String getDetail() { return detail; }
    public OffsetDateTime getRaisedAt() { return raisedAt; }
    public OffsetDateTime getResolvedAt() { return resolvedAt; }

    public void setResolvedAt(OffsetDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
}
