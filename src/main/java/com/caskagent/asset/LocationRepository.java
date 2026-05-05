package com.caskagent.asset;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LocationRepository extends JpaRepository<Location, Long> {
    Optional<Location> findByAssetId(Long assetId);
    long countByWarehouseId(Long warehouseId);
}
