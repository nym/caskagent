-- Indexes that matter once the dataset is at 1M casks. Listed separately so the
-- baseline migrations remain readable.

CREATE INDEX IF NOT EXISTS idx_asset_kind         ON asset(kind);
CREATE INDEX IF NOT EXISTS idx_location_warehouse ON location(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_operation_type     ON operation(type);
CREATE INDEX IF NOT EXISTS idx_provenance_op      ON provenance_event(operation_id);
