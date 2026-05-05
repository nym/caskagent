package com.caskagent.asset;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssetRepository extends JpaRepository<Asset, Long> {

    Optional<Asset> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Query("""
        SELECT DISTINCT a FROM Asset a
        LEFT JOIN a.tags t
        LEFT JOIN a.location l
        WHERE (:tag IS NULL OR t.name = :tag)
          AND (:warehouseId IS NULL OR l.warehouse.id = :warehouseId)
        ORDER BY a.id
    """)
    List<Asset> search(@Param("tag") String tag, @Param("warehouseId") Long warehouseId);

    /**
     * Paginated variant — pushes LIMIT/OFFSET to Postgres so we never materialize
     * the full result set in memory at scale (1M rows). Casts on params let
     * Postgres pick the right type when the param is NULL.
     */
    @Query(value = """
        SELECT a.* FROM asset a
        LEFT JOIN asset_tag at ON at.asset_id = a.id
        LEFT JOIN tag t        ON t.id        = at.tag_id
        LEFT JOIN location l   ON l.asset_id  = a.id
        WHERE (CAST(:tag AS TEXT) IS NULL OR t.name = CAST(:tag AS TEXT))
          AND (CAST(:warehouseId AS BIGINT) IS NULL OR l.warehouse_id = :warehouseId)
        GROUP BY a.id
        ORDER BY a.id
        LIMIT :lim OFFSET :off
        """, nativeQuery = true)
    List<Asset> searchPaged(@Param("tag") String tag,
                            @Param("warehouseId") Long warehouseId,
                            @Param("lim") int lim,
                            @Param("off") int off);

    /**
     * Inventory-page filter variant. Same as searchPaged but supports filtering
     * on kind, slug substring, distillery name substring, region name substring
     * and is_public. Each filter is optional; NULL means "no constraint".
     */
    @Query(value = """
        SELECT a.* FROM asset a
        LEFT JOIN location l   ON l.asset_id     = a.id
        LEFT JOIN distillery d ON d.id           = a.distillery_id
        LEFT JOIN region r     ON r.id           = d.region_id
        WHERE (CAST(:warehouseId AS BIGINT) IS NULL OR l.warehouse_id = :warehouseId)
          AND (CAST(:kind        AS TEXT)   IS NULL OR a.kind = CAST(:kind AS TEXT))
          AND (CAST(:slug        AS TEXT)   IS NULL OR a.slug ILIKE '%' || CAST(:slug AS TEXT) || '%')
          AND (CAST(:distillery  AS TEXT)   IS NULL OR d.name ILIKE '%' || CAST(:distillery AS TEXT) || '%')
          AND (CAST(:region      AS TEXT)   IS NULL OR r.name ILIKE '%' || CAST(:region AS TEXT) || '%')
          AND (CAST(:isPublic    AS BOOLEAN) IS NULL OR a.is_public = CAST(:isPublic AS BOOLEAN))
          AND (CAST(:storageType AS TEXT)   IS NULL OR l.storage_type = CAST(:storageType AS TEXT))
        ORDER BY a.id
        LIMIT :lim OFFSET :off
        """, nativeQuery = true)
    List<Asset> filterPaged(@Param("warehouseId") Long warehouseId,
                            @Param("kind") String kind,
                            @Param("slug") String slug,
                            @Param("distillery") String distillery,
                            @Param("region") String region,
                            @Param("isPublic") Boolean isPublic,
                            @Param("storageType") String storageType,
                            @Param("lim") int lim,
                            @Param("off") int off);

    @Query(value = """
        SELECT count(*) FROM asset a
        LEFT JOIN location l   ON l.asset_id     = a.id
        LEFT JOIN distillery d ON d.id           = a.distillery_id
        LEFT JOIN region r     ON r.id           = d.region_id
        WHERE (CAST(:warehouseId AS BIGINT) IS NULL OR l.warehouse_id = :warehouseId)
          AND (CAST(:kind        AS TEXT)   IS NULL OR a.kind = CAST(:kind AS TEXT))
          AND (CAST(:slug        AS TEXT)   IS NULL OR a.slug ILIKE '%' || CAST(:slug AS TEXT) || '%')
          AND (CAST(:distillery  AS TEXT)   IS NULL OR d.name ILIKE '%' || CAST(:distillery AS TEXT) || '%')
          AND (CAST(:region      AS TEXT)   IS NULL OR r.name ILIKE '%' || CAST(:region AS TEXT) || '%')
          AND (CAST(:isPublic    AS BOOLEAN) IS NULL OR a.is_public = CAST(:isPublic AS BOOLEAN))
          AND (CAST(:storageType AS TEXT)   IS NULL OR l.storage_type = CAST(:storageType AS TEXT))
        """, nativeQuery = true)
    long filterCount(@Param("warehouseId") Long warehouseId,
                     @Param("kind") String kind,
                     @Param("slug") String slug,
                     @Param("distillery") String distillery,
                     @Param("region") String region,
                     @Param("isPublic") Boolean isPublic,
                     @Param("storageType") String storageType);
}
