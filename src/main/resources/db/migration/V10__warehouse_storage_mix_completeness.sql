-- Tighten V9: when storage_mix is not NULL, require the canonical key set
-- (racked, palletized, dunnage) to be present and each value to be non-negative.
-- V9 already enforces sum-to-one within tolerance; combined, the three CHECKs
-- guarantee storage_mix is a complete, well-formed probability distribution.

ALTER TABLE warehouse
    ADD CONSTRAINT storage_mix_keys_present CHECK (
        storage_mix IS NULL OR storage_mix ?& array['racked', 'palletized', 'dunnage']
    ),
    ADD CONSTRAINT storage_mix_non_negative CHECK (
        storage_mix IS NULL OR (
            (storage_mix->>'racked')::numeric     >= 0 AND
            (storage_mix->>'palletized')::numeric >= 0 AND
            (storage_mix->>'dunnage')::numeric    >= 0
        )
    );
