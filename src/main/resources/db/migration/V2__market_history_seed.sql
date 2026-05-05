-- Seed asset_type_market_history with a synthetic price index for both whisky and rum casks.
-- v1 only: out-of-scope to ingest live market data (TASK-002 resolved scope).
-- Idempotent on the unique (asset_type_id, as_of) constraint via ON CONFLICT.

DO $$
DECLARE
    macallan_id  BIGINT;
    appleton_id  BIGINT;
BEGIN
    -- Insert reference asset types if they do not already exist.
    INSERT INTO asset_type (name, kind) VALUES ('Macallan-18yr', 'whisky')
        ON CONFLICT (name) DO NOTHING;
    INSERT INTO asset_type (name, kind) VALUES ('Appleton-21yr', 'rum')
        ON CONFLICT (name) DO NOTHING;

    SELECT id INTO macallan_id FROM asset_type WHERE name = 'Macallan-18yr';
    SELECT id INTO appleton_id FROM asset_type WHERE name = 'Appleton-21yr';

    -- Twelve months of synthetic price index values.
    INSERT INTO asset_type_market_history (asset_type_id, as_of, price_index) VALUES
        (macallan_id, DATE '2025-05-01', 100.0000),
        (macallan_id, DATE '2025-06-01', 101.5000),
        (macallan_id, DATE '2025-07-01', 102.7500),
        (macallan_id, DATE '2025-08-01', 104.1000),
        (macallan_id, DATE '2025-09-01', 105.6000),
        (macallan_id, DATE '2025-10-01', 106.9000),
        (macallan_id, DATE '2025-11-01', 108.2500),
        (macallan_id, DATE '2025-12-01', 109.8000),
        (macallan_id, DATE '2026-01-01', 111.0000),
        (macallan_id, DATE '2026-02-01', 112.4000),
        (macallan_id, DATE '2026-03-01', 113.9500),
        (macallan_id, DATE '2026-04-01', 115.2000),

        (appleton_id, DATE '2025-05-01',  80.0000),
        (appleton_id, DATE '2025-06-01',  80.7500),
        (appleton_id, DATE '2025-07-01',  81.6000),
        (appleton_id, DATE '2025-08-01',  82.5500),
        (appleton_id, DATE '2025-09-01',  83.4000),
        (appleton_id, DATE '2025-10-01',  84.3500),
        (appleton_id, DATE '2025-11-01',  85.2500),
        (appleton_id, DATE '2025-12-01',  86.1500),
        (appleton_id, DATE '2026-01-01',  87.1000),
        (appleton_id, DATE '2026-02-01',  88.0500),
        (appleton_id, DATE '2026-03-01',  89.0000),
        (appleton_id, DATE '2026-04-01',  89.9500)
    ON CONFLICT (asset_type_id, as_of) DO NOTHING;
END $$;
