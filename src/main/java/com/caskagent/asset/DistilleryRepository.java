package com.caskagent.asset;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistilleryRepository extends JpaRepository<Distillery, Long> {
    List<Distillery> findByRegionId(Long regionId);
}
