-- Marketing/display attributes for warehouses.
-- Lets the frontend "About our warehouses" section read from /api/warehouses
-- instead of a static JSON file.
-- All columns nullable: legacy rows (created without these fields) keep working.
-- Seed scripts (scripts/seed-million.sql) own the data.

ALTER TABLE warehouse
    ADD COLUMN tagline        TEXT,
    ADD COLUMN description    TEXT,
    ADD COLUMN area_sqft      INT,
    ADD COLUMN capacity_casks INT,
    ADD COLUMN storage_types  JSONB,
    ADD COLUMN storage_mix    JSONB;
