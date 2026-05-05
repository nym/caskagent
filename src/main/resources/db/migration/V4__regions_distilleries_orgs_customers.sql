-- Geography + ownership entities introduced for the multi-warehouse / multi-distillery
-- model (TASK-014 follow-up to support a richer 1M-cask demo dataset).
-- Region (1) -→ Distillery (n)
-- Organization (1) -→ Customer (n)

CREATE TABLE region (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name    TEXT   NOT NULL UNIQUE,
    country TEXT   NOT NULL
);

CREATE TABLE distillery (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    region_id   BIGINT NOT NULL REFERENCES region(id),
    name        TEXT   NOT NULL UNIQUE,
    established INT,
    description TEXT
);
CREATE INDEX idx_distillery_region ON distillery(region_id);

CREATE TABLE organization (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            TEXT   NOT NULL UNIQUE,
    registration_no TEXT
);

CREATE TABLE customer (
    id           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    org_id       BIGINT      NOT NULL REFERENCES organization(id),
    display_name TEXT        NOT NULL,
    email        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customer_org ON customer(org_id);
