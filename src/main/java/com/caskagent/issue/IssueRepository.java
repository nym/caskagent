package com.caskagent.issue;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueRepository extends JpaRepository<Issue, Long> {
    List<Issue> findByAssetIdOrderByRaisedAtDesc(Long assetId);
    boolean existsByAssetIdAndIssueTypeNameAndResolvedAtIsNull(Long assetId, String issueTypeName);
}
