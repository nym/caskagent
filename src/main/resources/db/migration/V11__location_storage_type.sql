-- Add storage_type to location so a cask's slot type (racked / palletized /
-- dunnage) is a first-class field rather than something inferred from a
-- warehouse-level proportion.
--
-- Backfill is stratified per warehouse using each warehouse's storage_mix:
-- locations are ordered by id within a warehouse, then the first
-- ceil(N * mix.racked) get 'racked', the next ceil(N * mix.palletized) get
-- 'palletized', and the remainder get 'dunnage'. Warehouses with NULL
-- storage_mix default to all 'racked'.

ALTER TABLE location
    ADD COLUMN storage_type TEXT;

WITH ranked AS (
    SELECT
        l.id,
        l.warehouse_id,
        ROW_NUMBER() OVER (PARTITION BY l.warehouse_id ORDER BY l.id) AS rn,
        COUNT(*) OVER (PARTITION BY l.warehouse_id)                    AS n,
        COALESCE((w.storage_mix->>'racked')::numeric,     1.0) AS p_racked,
        COALESCE((w.storage_mix->>'palletized')::numeric, 0.0) AS p_palletized
    FROM location l
    JOIN warehouse w ON w.id = l.warehouse_id
)
UPDATE location SET storage_type = (
    SELECT CASE
        WHEN ranked.rn <= CEIL(ranked.n * ranked.p_racked)                              THEN 'racked'
        WHEN ranked.rn <= CEIL(ranked.n * ranked.p_racked) + CEIL(ranked.n * ranked.p_palletized) THEN 'palletized'
        ELSE 'dunnage'
    END
    FROM ranked
    WHERE ranked.id = location.id
);

ALTER TABLE location
    ALTER COLUMN storage_type SET NOT NULL,
    ADD CONSTRAINT storage_type_valid CHECK (storage_type IN ('racked', 'palletized', 'dunnage'));

CREATE INDEX idx_location_warehouse_storage ON location(warehouse_id, storage_type);
