package com.caskagent.asset;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssetTypeMarketHistoryRepository extends JpaRepository<AssetTypeMarketHistory, Long> {
    List<AssetTypeMarketHistory> findByAssetTypeIdOrderByAsOfAsc(Long assetTypeId);
}
