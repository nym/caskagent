-- Baseline schema for caskagent v1.
-- Mirrors docs/DOMAIN.md. See that file for invariants.

-- ----------------------------------------------------------------------------
-- Identity (stub per TASK-000; replaced when real auth lands)

CREATE TABLE app_user (
    id           BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    display_name TEXT         NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO app_user (id, display_name) OVERRIDING SYSTEM VALUE
VALUES (1, 'stub user');

-- Re-align identity sequence past the seed row.
SELECT setval(
    pg_get_serial_sequence('app_user', 'id'),
    (SELECT MAX(id) FROM app_user)
);

-- ----------------------------------------------------------------------------
-- Asset taxonomy and market history (per asset-type, both whisky and rum casks)

CREATE TABLE asset_type (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT   NOT NULL UNIQUE,
    kind TEXT   NOT NULL CHECK (kind IN ('whisky', 'rum'))
);

CREATE TABLE asset_type_market_history (
    id            BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_type_id BIGINT         NOT NULL REFERENCES asset_type(id),
    as_of         DATE           NOT NULL,
    price_index   NUMERIC(12, 4) NOT NULL,
    UNIQUE (asset_type_id, as_of)
);

-- ----------------------------------------------------------------------------
-- Warehouses, locations, assets

CREATE TABLE warehouse (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT   NOT NULL
);

CREATE TABLE asset (
    id            BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner_id      BIGINT       NOT NULL REFERENCES app_user(id),
    asset_type_id BIGINT       NOT NULL REFERENCES asset_type(id),
    kind          TEXT         NOT NULL CHECK (kind IN ('whisky', 'rum')),
    slug          TEXT         NOT NULL UNIQUE,
    title         TEXT         NOT NULL,
    poetry        TEXT,
    photo_url     TEXT,
    is_public     BOOLEAN      NOT NULL DEFAULT false,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_asset_owner ON asset(owner_id);
CREATE INDEX idx_asset_public ON asset(is_public) WHERE is_public = true;

CREATE TABLE location (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouse(id),
    rack         INT    NOT NULL,
    row_idx      INT    NOT NULL,
    col_idx      INT    NOT NULL,
    asset_id     BIGINT REFERENCES asset(id) UNIQUE,
    UNIQUE (warehouse_id, rack, row_idx, col_idx)
);

-- ----------------------------------------------------------------------------
-- Tags

CREATE TABLE tag (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT   NOT NULL UNIQUE
);

CREATE TABLE asset_tag (
    asset_id BIGINT NOT NULL REFERENCES asset(id) ON DELETE CASCADE,
    tag_id   BIGINT NOT NULL REFERENCES tag(id) ON DELETE CASCADE,
    PRIMARY KEY (asset_id, tag_id)
);

-- ----------------------------------------------------------------------------
-- Operations (append-only) and derived provenance

CREATE TABLE operation (
    id        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_id  BIGINT      NOT NULL REFERENCES asset(id),
    type      TEXT        NOT NULL CHECK (type IN ('fill', 'disgorge', 'sample', 'regauge', 're_rack')),
    payload   JSONB       NOT NULL DEFAULT '{}'::jsonb,
    at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_operation_asset_at ON operation(asset_id, at);

CREATE TABLE provenance_event (
    id           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    operation_id BIGINT      NOT NULL UNIQUE REFERENCES operation(id),
    asset_id     BIGINT      NOT NULL REFERENCES asset(id),
    summary      TEXT        NOT NULL,
    at           TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_provenance_asset_at ON provenance_event(asset_id, at);

-- ----------------------------------------------------------------------------
-- Issues: built-in detectors plus user-defined types (CRUD owned by TASK-001)

CREATE TABLE issue_type (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT   NOT NULL UNIQUE,
    description TEXT,
    severity    TEXT   NOT NULL CHECK (severity IN ('low', 'medium', 'high'))
);

INSERT INTO issue_type (name, description, severity) VALUES
    ('LPA_drop',  'Litres of Pure Alcohol drop beyond expected angels-share', 'high'),
    ('bulk_drop', 'Bulk volume drop beyond regauge tolerance',                'high');

CREATE TABLE issue (
    id            BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_id      BIGINT      NOT NULL REFERENCES asset(id),
    issue_type_id BIGINT      NOT NULL REFERENCES issue_type(id),
    detail        TEXT,
    raised_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at   TIMESTAMPTZ
);
CREATE INDEX idx_issue_asset ON issue(asset_id);
CREATE INDEX idx_issue_open ON issue(asset_id) WHERE resolved_at IS NULL;
