-- Enrich asset with provenance + ownership FKs and denormalised display fields
-- needed by the detail page at scale. Expand operation types to cover the full
-- in-warehouse lifecycle (transfer, service_out / service_in, bottle).

ALTER TABLE asset
    ADD COLUMN distillery_id           BIGINT REFERENCES distillery(id),
    ADD COLUMN customer_id             BIGINT REFERENCES customer(id),
    ADD COLUMN vintage                 INT,
    ADD COLUMN fill_abv                NUMERIC(4, 2),
    ADD COLUMN original_volume_litres  NUMERIC(8, 2);

CREATE INDEX idx_asset_distillery ON asset(distillery_id);
CREATE INDEX idx_asset_customer   ON asset(customer_id);
CREATE INDEX idx_asset_vintage    ON asset(vintage);

-- Operation types: prior set was {fill, disgorge, sample, regauge, re_rack}.
-- New set adds:
--   transfer    — cross-warehouse move (payload.from_warehouse_id, .to_warehouse_id)
--   service_out — pulled off the rack for sampling/bottling preparation
--   service_in  — returned to the rack
--   bottle      — terminal: cask is bottled, no longer in inventory
ALTER TABLE operation DROP CONSTRAINT operation_type_check;
ALTER TABLE operation ADD CONSTRAINT operation_type_check CHECK (
    type IN ('fill', 'disgorge', 'sample', 'regauge', 're_rack',
             'transfer', 'service_out', 'service_in', 'bottle')
);
