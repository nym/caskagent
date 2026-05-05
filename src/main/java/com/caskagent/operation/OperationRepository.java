package com.caskagent.operation;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OperationRepository extends JpaRepository<Operation, Long> {
    List<Operation> findByAssetIdOrderByAtAsc(Long assetId);
    Optional<Operation> findFirstByAssetIdAndTypeOrderByAtAsc(Long assetId, String type);
    Optional<Operation> findFirstByAssetIdAndTypeOrderByAtDesc(Long assetId, String type);
}
