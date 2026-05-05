-- Demo seed: 1,000,000 casks across 5 warehouses, 30 distilleries in 6 regions,
-- 100,000 customers across 200 organisations. Bulk-loaded via generate_series
-- in a single transaction; expect ~30-90s on a laptop.
--
-- Three of the five warehouses (Glenrothes, Strand, Campus — IDs 1-3) carry
-- marketing data and fill at 80% of stated capacity (6,400 + 16,000 + 56,000 =
-- 78,400 casks). The remaining 921,600 casks live in two bulk warehouses
-- (IDs 4-5) that have no marketing data; they exist only to give /api/assets
-- and /api/warehouses/{id}/assets a realistic working set.
--
-- Idempotent: wipes the dynamic tables first (asset, location, ops, etc.) but
-- leaves the schema, app_user, and built-in issue_types intact.
--
-- Invoke:   just seed
-- Or:       psql "$DATABASE_URL" -f scripts/seed-million.sql

BEGIN;

-- ----------------------------------------------------------------------------
-- The personal owner (id=1, "Craig McPeat") is created in V1 and renamed in
-- V14. Add a second app_user (id=2) to absorb the bulk demo casks so Craig
-- only owns the small collection set rendered by /me. Idempotent across
-- re-seeds because app_user is not truncated below.
INSERT INTO app_user (id, display_name) OVERRIDING SYSTEM VALUE
VALUES (2, 'Bulk Demo Estate')
ON CONFLICT (id) DO NOTHING;

SELECT setval(
    pg_get_serial_sequence('app_user', 'id'),
    (SELECT MAX(id) FROM app_user)
);

-- ----------------------------------------------------------------------------
-- Wipe dynamic data
TRUNCATE
    issue,
    provenance_event,
    operation,
    location,
    asset_tag,
    asset,
    tag,
    asset_type,
    warehouse,
    customer,
    organization,
    distillery,
    region
RESTART IDENTITY CASCADE;

-- ----------------------------------------------------------------------------
-- Geography: 6 regions, 30 distilleries (5 per region on average)
INSERT INTO region (name, country) VALUES
    ('Speyside',     'Scotland'),
    ('Highlands',    'Scotland'),
    ('Islay',        'Scotland'),
    ('Lowlands',     'Scotland'),
    ('Campbeltown',  'Scotland'),
    ('Caribbean',    'Jamaica');

INSERT INTO distillery (region_id, name, established, description) VALUES
    -- Speyside (1)
    (1, 'Macallan',    1824, 'Sherry-cask matured single malts'),
    (1, 'Glenfiddich', 1886, 'Family-owned Speyside icon'),
    (1, 'Glenlivet',   1824, 'First licensed distillery in the parish'),
    (1, 'Aberlour',    1879, 'Sherried Speyside character'),
    (1, 'Balvenie',    1892, 'Hand-malted floor maltings'),
    -- Highlands (2)
    (2, 'Glenmorangie',  1843, 'Tall stills, light spirit'),
    (2, 'Dalmore',       1839, 'Royal stag emblem'),
    (2, 'Oban',          1794, 'West-coast small-still distillery'),
    (2, 'Old Pulteney',  1826, 'Maritime Highlands'),
    (2, 'Clynelish',     1819, 'Waxy character'),
    -- Islay (3)
    (3, 'Ardbeg',  1815, 'Heavily peated Islay'),
    (3, 'Lagavulin',1816, 'Smoky and oily'),
    (3, 'Laphroaig',1815, 'Iodine and seaweed'),
    (3, 'Bowmore', 1779, 'Oldest legal Islay distillery'),
    (3, 'Bruichladdich', 1881, 'Progressive Hebridean'),
    -- Lowlands (4)
    (4, 'Auchentoshan', 1823, 'Triple-distilled grain'),
    (4, 'Glenkinchie',  1837, 'Lowland malt of Edinburgh'),
    (4, 'Bladnoch',     1817, 'Southernmost mainland distillery'),
    (4, 'Annandale',    1830, 'Re-opened heritage distillery'),
    (4, 'Daftmill',     2005, 'Farm distillery'),
    -- Campbeltown (5)
    (5, 'Springbank',  1828, 'Family-owned Campbeltown'),
    (5, 'Glen Scotia', 1832, 'Coastal Campbeltown'),
    (5, 'Glengyle',    2004, 'Revived Kilkerran brand'),
    (5, 'Hazelburn',   1997, 'Triple-distilled Springbank line'),
    (5, 'Longrow',     1973, 'Heavily peated Springbank line'),
    -- Caribbean rum (6)
    (6, 'Appleton Estate', 1749, 'Jamaican pot-still rum'),
    (6, 'Hampden Estate',  1753, 'High-ester Jamaican rum'),
    (6, 'Worthy Park',     1670, 'Jamaican pot-still rum'),
    (6, 'Long Pond',       1753, 'Jamaican rum heritage estate'),
    (6, 'Monymusk',        1747, 'Jamaican pot- and column-still rum');

-- ----------------------------------------------------------------------------
-- Asset types: one per distillery × age statement (30 rows, kept simple)
INSERT INTO asset_type (name, kind)
SELECT d.name || ' ' || age.years || 'yr',
       CASE WHEN d.region_id = 6 THEN 'rum' ELSE 'whisky' END
FROM distillery d
CROSS JOIN (VALUES (12)) AS age(years);

-- ----------------------------------------------------------------------------
-- Organisations: 200 (each holds an average of 500 customers)
INSERT INTO organization (name, registration_no)
SELECT 'Organisation #' || lpad(g::text, 3, '0'),
       'ORG' || lpad(g::text, 5, '0')
FROM generate_series(1, 200) g;

-- Customers: 100,000 spread over 12 country/language pairs.
-- Country/language picked via deterministic modulo so distribution is repeatable.
WITH locales(idx, country, language) AS (
    VALUES
      ( 0, 'Scotland',       'en-GB'),
      ( 1, 'United States',  'en-US'),
      ( 2, 'Japan',          'ja'   ),
      ( 3, 'China',          'zh'   ),
      ( 4, 'Germany',        'de'   ),
      ( 5, 'France',          'fr'   ),
      ( 6, 'Brazil',         'pt-BR'),
      ( 7, 'Spain',          'es'   ),
      ( 8, 'Italy',          'it'   ),
      ( 9, 'Australia',      'en-AU'),
      (10, 'India',          'hi'   ),
      (11, 'South Korea',    'ko'   )
)
INSERT INTO customer (org_id, display_name, email, country, language)
SELECT
    ((g - 1) % 200) + 1                                      AS org_id,
    'Customer #' || lpad(g::text, 6, '0')                    AS display_name,
    'cust' || g || '@example.com'                            AS email,
    l.country,
    l.language
FROM generate_series(1, 100000) g
JOIN locales l ON l.idx = ((g - 1) % 12);

-- ----------------------------------------------------------------------------
-- Warehouses: 3 with marketing data (drives /api/warehouses for the frontend
-- "About our warehouses" section), 2 bulk fillers with no marketing data.
-- Marketing capacities sum to 98,000; marketing warehouses fill at 80% →
-- 78,400 casks. Bulk warehouses absorb the remaining 921,600 to keep demo
-- scale at 1,000,000.
--
-- Location blocks below look warehouses up by name, so reordering these
-- INSERTs is safe.
INSERT INTO warehouse (
    name, tagline, description, area_sqft, capacity_casks, storage_types, storage_mix
) VALUES
    ('Glenrothes', 'Where it all began',
     'Our first warehouse, now home to many of our mature and rare casks, conveniently located next to our bottling line.',
     25000, 8000,
     '["Dunnage", "Racking", "Palletised"]'::jsonb,
     '{"racked": 0.6, "palletized": 0.36, "dunnage": 0.04}'::jsonb),
    ('Strand', 'Long-term maturation and transfers',
     'This is home for most of our younger stock for long-term maturation as well as a base for whisky transfers and new cask fillings.',
     55000, 20000,
     '["Dunnage", "Palletised"]'::jsonb,
     '{"racked": 0, "palletized": 0.9, "dunnage": 0.1}'::jsonb),
    ('Campus', 'Our latest, doubling capacity',
     'With the rapid growth of Volpe & Castello, Campus is our latest warehouse which allows us to more than double our cask storage capacity, opening in Q2 2025.',
     201000, 70000,
     '["Racked", "Dunnage", "Palletised"]'::jsonb,
     '{"racked": 0.6, "palletized": 0.36, "dunnage": 0.04}'::jsonb);

INSERT INTO warehouse (name) VALUES
    ('Speyside Vault'),
    ('Caribbean Bond');

-- ----------------------------------------------------------------------------
-- Casks: 1,000,000 total. Asset_id ranges (relies on this single INSERT
-- preserving generate_series order so id 1..1000000 is contiguous):
--   1..6,400        → Glenrothes (warehouse 1)
--   6,401..22,400   → Strand     (warehouse 2)
--   22,401..78,400  → Campus     (warehouse 3)
--   78,401..539,200 → Speyside Vault   (warehouse 4)
--   539,201..1M     → Caribbean Bond   (warehouse 5)
DO $$
DECLARE
    total CONSTANT BIGINT := 1000000;
BEGIN
    -- Slug format: "{distillery}-{vintage}-{kind}-{volL}l-{n}" where n is a
    -- per-(distillery, vintage, kind, volL) sequence. The unique-asset-slug
    -- constraint demands a discriminator, but the leading components are
    -- human-meaningful instead of an opaque id.
    INSERT INTO asset (
        owner_id, asset_type_id, distillery_id, customer_id, kind, slug, title,
        vintage, fill_abv, original_volume_litres, is_public, created_at
    )
    WITH gen AS (
        SELECT g,
               ((g - 1) % 30) + 1                                                       AS dist_id,
               ((g - 1) % 100000) + 1                                                   AS cust_id,
               (2000 + ((g::bigint * 7919) % 25))::int                                  AS vintage,
               round((58 + ((g::bigint * 5347) % 800) / 100.0)::numeric, 2)             AS abv,
               round((200 + ((g::bigint * 6151) % 10000) / 100.0)::numeric, 2)          AS vol,
               CASE WHEN (((g - 1) % 30) + 1) <= 25 THEN 'whisky' ELSE 'rum' END        AS knd
        FROM generate_series(1, total) g
    ),
    enriched AS (
        SELECT gen.*,
               regexp_replace(lower(d.name), '[^a-z0-9]+', '-', 'g')                   AS dname,
               floor(gen.vol)::int                                                       AS vol_l,
               ROW_NUMBER() OVER (
                   PARTITION BY gen.dist_id, gen.vintage, gen.knd, floor(gen.vol)::int
                   ORDER BY gen.g
               )                                                                         AS seq
        FROM gen
        JOIN distillery d ON d.id = gen.dist_id
    )
    SELECT
        -- First 43 casks belong to Craig (id=1) — matches the size of
        -- collection.json + portfolio.json, the static fixtures on /me).
        -- The rest are owned by the bulk demo estate (id=2).
        CASE WHEN g <= 43 THEN 1 ELSE 2 END,
        dist_id,
        dist_id,
        cust_id,
        knd,
        dname || '-' || vintage || '-' || knd || '-' || vol_l || 'l-' || seq,
        'Cask #' || g,
        vintage,
        abv,
        vol,
        (g % 1000 = 0),                                    -- 0.1% public
        now() - ((g % 7300) * interval '1 day')            -- spread over 20 years
    FROM enriched
    ORDER BY g;
END $$;

-- Locations: pin each cask to a deterministic slot. Each warehouse has its
-- own rack/row/col geometry. Marketing warehouses fill at 80% of capacity;
-- bulk warehouses fill 100% of their (much larger) layout.
--   Glenrothes:     4 racks ×  40 rows ×  50 cols → 8,000 cap,   6,400 occupied
--   Strand:         5 racks ×  40 rows × 100 cols → 20,000 cap, 16,000 occupied
--   Campus:         7 racks × 100 rows × 100 cols → 70,000 cap, 56,000 occupied
--   Speyside Vault: 8 racks ×  80 rows × 720 cols → 460,800 cap, all occupied
--   Caribbean Bond: 8 racks ×  80 rows × 720 cols → 460,800 cap, all occupied
--
-- Warehouse IDs are looked up by name rather than hard-coded so reordering the
-- INSERT INTO warehouse block above doesn't silently mis-pin every cask.
-- The asset_id offsets (g, g+6400, etc.) still rely on the asset INSERT being
-- the only one in the script and assigning IDs 1..1,000,000 contiguously.
-- storage_type stratification per warehouse mirrors V11's backfill logic:
-- the first ceil(N * racked) locations get 'racked', then ceil(N * palletized)
-- get 'palletized', the remainder 'dunnage'. Warehouses with NULL storage_mix
-- (Speyside Vault, Caribbean Bond) default to 100% 'racked'.
--
-- Glenrothes (n=6400, mix 0.60/0.36/0.04): racked 1..3840, palletized 3841..6144, dunnage 6145..6400
-- Strand     (n=16000, mix 0.00/0.90/0.10): palletized 1..14400, dunnage 14401..16000
-- Campus     (n=56000, mix 0.60/0.36/0.04): racked 1..33600, palletized 33601..53760, dunnage 53761..56000
INSERT INTO location (warehouse_id, rack, row_idx, col_idx, storage_type, asset_id)
SELECT (SELECT id FROM warehouse WHERE name = 'Glenrothes'),
       ((g - 1) % 4) + 1,
       (((g - 1) / 4) % 40) + 1,
       ((((g - 1) / 4) / 40) % 50) + 1,
       CASE WHEN g <= 3840 THEN 'racked'
            WHEN g <= 6144 THEN 'palletized'
            ELSE 'dunnage' END,
       g
FROM generate_series(1, 6400) g;

INSERT INTO location (warehouse_id, rack, row_idx, col_idx, storage_type, asset_id)
SELECT (SELECT id FROM warehouse WHERE name = 'Strand'),
       ((g - 1) % 5) + 1,
       (((g - 1) / 5) % 40) + 1,
       ((((g - 1) / 5) / 40) % 100) + 1,
       CASE WHEN g <= 14400 THEN 'palletized'
            ELSE 'dunnage' END,
       g + 6400
FROM generate_series(1, 16000) g;

INSERT INTO location (warehouse_id, rack, row_idx, col_idx, storage_type, asset_id)
SELECT (SELECT id FROM warehouse WHERE name = 'Campus'),
       ((g - 1) % 7) + 1,
       (((g - 1) / 7) % 100) + 1,
       ((((g - 1) / 7) / 100) % 100) + 1,
       CASE WHEN g <= 33600 THEN 'racked'
            WHEN g <= 53760 THEN 'palletized'
            ELSE 'dunnage' END,
       g + 22400
FROM generate_series(1, 56000) g;

INSERT INTO location (warehouse_id, rack, row_idx, col_idx, storage_type, asset_id)
SELECT (SELECT id FROM warehouse WHERE name = 'Speyside Vault'),
       ((g - 1) % 8) + 1,
       (((g - 1) / 8) % 80) + 1,
       ((((g - 1) / 8) / 80) % 720) + 1,
       'racked',
       g + 78400
FROM generate_series(1, 460800) g;

INSERT INTO location (warehouse_id, rack, row_idx, col_idx, storage_type, asset_id)
SELECT (SELECT id FROM warehouse WHERE name = 'Caribbean Bond'),
       ((g - 1) % 8) + 1,
       (((g - 1) / 8) % 80) + 1,
       ((((g - 1) / 8) / 80) % 720) + 1,
       'racked',
       g + 539200
FROM generate_series(1, 460800) g;

-- Sanity check: catch silent drift if anyone changes a warehouse's cask count
-- without updating the asset_id offsets above. Fails the transaction loudly.
DO $$
DECLARE
    expected RECORD;
    actual_count BIGINT;
BEGIN
    FOR expected IN
        SELECT * FROM (VALUES
            ('Glenrothes',     6400),
            ('Strand',        16000),
            ('Campus',        56000),
            ('Speyside Vault', 460800),
            ('Caribbean Bond', 460800)
        ) AS t(wname, expected_count)
    LOOP
        SELECT count(*) INTO actual_count
        FROM location l JOIN warehouse w ON w.id = l.warehouse_id
        WHERE w.name = expected.wname;

        IF actual_count <> expected.expected_count THEN
            RAISE EXCEPTION 'warehouse % expected % locations, got %',
                expected.wname, expected.expected_count, actual_count;
        END IF;
    END LOOP;
END $$;

-- Real expression / brand names for every cask, with an optional cask
-- qualifier. Mirrors V13 — see that migration for the rationale.
UPDATE asset SET title =
    CASE kind
        WHEN 'whisky' THEN
            (ARRAY[
                'Octomore', 'Ledaig', 'Lagavulin', 'Laphroaig', 'Ardbeg',
                'Caol Ila', 'Bowmore', 'Bruichladdich', 'Port Charlotte',
                'Talisker', 'Highland Park', 'Springbank', 'Hazelburn',
                'Longrow', 'Glenfarclas', 'Glenlivet', 'Macallan',
                'Glenmorangie', 'Aberlour', 'Cardhu', 'Glenfiddich',
                'Balvenie', 'Kavalan', 'Yamazaki', 'Hakushu', 'Hibiki',
                'Nikka Yoichi', 'Nikka Miyagikyo', 'Redbreast', 'Connemara',
                'Teeling', 'Mortlach', 'Strathisla', 'Old Pulteney',
                'Dalwhinnie', 'Tomatin', 'AnCnoc', 'Glenrothes', 'Speyburn',
                'Glen Grant', 'Tomintoul', 'Tamdhu', 'Cragganmore',
                'Glenburgie', 'Linkwood', 'Mannochmore', 'Inchgower',
                'Tormore', 'Tobermory', 'Bunnahabhain'
            ])[(id % 50) + 1]
        ELSE
            (ARRAY[
                'Appleton Estate', 'Hampden Estate', 'Long Pond',
                'Worthy Park', 'Monymusk', 'Foursquare', 'Plantation',
                'Diplomatico'
            ])[(id % 8) + 1]
    END
    || COALESCE(
        ' ' || (ARRAY[
            '1st Fill Bourbon', '2nd Fill Bourbon', 'Refill Bourbon',
            '1st Fill Sherry', 'Oloroso Sherry', 'PX Sherry',
            'Port Pipe', 'Madeira Cask',
            NULL, NULL, NULL, NULL
        ])[((id / 7) % 12) + 1],
        ''
    );

-- Fill operation per cask
INSERT INTO operation (asset_id, type, payload, at)
SELECT
    g,
    'fill',
    jsonb_build_object(
        'volume_litres', 200 + ((g::bigint * 6151) % 10000) / 100.0,
        'abv',           58 + ((g::bigint * 5347) % 800)   / 100.0
    ),
    now() - ((g % 7300) * interval '1 day')
FROM generate_series(1, 1000000) g;

-- Provenance for fills
INSERT INTO provenance_event (operation_id, asset_id, summary, at)
SELECT id, asset_id,
       'Fill: ' || (payload->>'volume_litres') || 'L',
       at
FROM operation
WHERE type = 'fill';

-- 10% of casks get a regauge — exercises the angels-share / issue paths
INSERT INTO operation (asset_id, type, payload, at)
SELECT
    asset_id,
    'regauge',
    jsonb_build_object(
        'volume_litres', greatest(170, (payload->>'volume_litres')::numeric - ((id::bigint * 13) % 1500) / 100.0),
        'abv',           greatest(55,  (payload->>'abv')::numeric         - ((id::bigint * 17) % 200)  / 100.0)
    ),
    at + interval '5 years'
FROM operation
WHERE type = 'fill' AND asset_id % 10 = 0;

-- Provenance for those regauges
INSERT INTO provenance_event (operation_id, asset_id, summary, at)
SELECT o.id, o.asset_id,
       'Regauge: ' || (o.payload->>'volume_litres') || 'L',
       o.at
FROM operation o
LEFT JOIN provenance_event p ON p.operation_id = o.id
WHERE o.type = 'regauge' AND p.id IS NULL;

COMMIT;

-- Quick sanity counts
SELECT 'casks'     AS what, count(*) FROM asset
UNION ALL SELECT 'locations',         count(*) FROM location
UNION ALL SELECT 'fills',             count(*) FROM operation WHERE type = 'fill'
UNION ALL SELECT 'regauges',          count(*) FROM operation WHERE type = 'regauge'
UNION ALL SELECT 'provenance events', count(*) FROM provenance_event
UNION ALL SELECT 'distilleries',      count(*) FROM distillery
UNION ALL SELECT 'organizations',     count(*) FROM organization
UNION ALL SELECT 'customers',         count(*) FROM customer
UNION ALL SELECT 'unique countries',  count(DISTINCT country) FROM customer
UNION ALL SELECT 'unique languages',  count(DISTINCT language) FROM customer
UNION ALL SELECT 'warehouses',        count(*) FROM warehouse;
