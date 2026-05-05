package com.caskagent.operation;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProvenanceEventRepository extends JpaRepository<ProvenanceEvent, Long> {
    List<ProvenanceEvent> findByAssetIdOrderByAtAsc(Long assetId);
}
