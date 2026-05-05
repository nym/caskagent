-- TASK-012 follow-up: assets carry an arbitrary list of named documents
-- (filename + url), shown on the asset detail page per README §Frontend.
-- JSONB so the structure can grow without a schema migration per change.

ALTER TABLE asset
    ADD COLUMN documents JSONB NOT NULL DEFAULT '[]'::jsonb;
