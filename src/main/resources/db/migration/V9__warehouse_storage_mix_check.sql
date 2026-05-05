-- Enforce that storage_mix sums to ~1.0 when present. Tolerance 0.001 so
-- rounding to 3 decimals (e.g. {0.600, 0.360, 0.040}) is accepted but a row
-- like {0.5, 0.5, 0.5} is rejected at INSERT/UPDATE time.
-- NULL is allowed: bulk demo warehouses without marketing data have NULL
-- storage_mix and the marketing API filters them out at /api/warehouses.

ALTER TABLE warehouse
    ADD CONSTRAINT storage_mix_sums_to_one CHECK (
        storage_mix IS NULL OR abs(
            COALESCE((storage_mix->>'racked')::numeric, 0) +
            COALESCE((storage_mix->>'palletized')::numeric, 0) +
            COALESCE((storage_mix->>'dunnage')::numeric, 0) - 1
        ) < 0.001
    );
