# Domain Model — caskagent

> **Source of truth** for the v1 schema and business invariants.
> Owns: TASK-002. Consumed by: TASK-003 (Flyway baseline), TASK-005, TASK-006, TASK-007, TASK-008.

---

## Glossary

- **Asset** — a discrete maturing cask the owner tracks. Either a **whisky** or a **rum** cask. (The cylindrical "cask" 3D shape in the frontend is purely a render shape; it never appears in schema or API as a separate concept.)
- **Asset type** — the trade classification ("Macallan 18-year", "Appleton 21-year"). Drives market-history lookups.
- **Tag** — owner-applied label (supplier, distillery of origin, custom grouping). Many-to-many with assets.
- **Warehouse** — a physical building.
- **Location** — a slot inside a warehouse: `(warehouse_id, rack, row_idx, col_idx)`. Unique. (`row_idx`/`col_idx` chosen over `row`/`col` to avoid SQL reserved-word collisions.)
- **Operation** — an event applied to an asset: `fill`, `disgorge`, `sample`, `regauge`, `re-rack`. Append-only log.
- **Provenance event** — an immutable summary record derived 1:1 from an operation. Drives the chain-of-custody timeline.
- **Issue** — a flag raised against an asset. Type is one of `LPA_drop`, `bulk_drop`, or any user-defined `issue_type`.
- **Angels' share** — derived. Cumulative volume loss computed from regauge deltas. Never stored as a column.

## Invariants

1. `cask` does not exist in schema. The 3D cask shape is a render-only stand-in for any asset.
2. `provenance_event` is *write-once via the operations log*. It has no manual write path; the operation insert generates it in the same transaction.
3. Angels' share is derived. No column, no insert path. Computed by `AngelsShareService` from the regauge operations stream.
4. Market history is per **asset_type**, not per asset. v1 ships with seeded data only — live ingestion is out of scope.
5. `asset.is_public` gates all public-page reads at the controller layer. Public reads do not require auth.
6. `asset.owner_id` is NOT NULL and references `user(id)`. With stub identity (TASK-000), all assets default to `owner_id=1`.

## ER overview

```mermaid
erDiagram
    USER ||--o{ ASSET : owns
    ASSET_TYPE ||--o{ ASSET : classifies
    ASSET_TYPE ||--o{ ASSET_TYPE_MARKET_HISTORY : "has prices"
    ASSET ||--o{ ASSET_TAG : "tagged by"
    TAG ||--o{ ASSET_TAG : "applies to"
    WAREHOUSE ||--o{ LOCATION : contains
    LOCATION ||--o| ASSET : "currently holds"
    ASSET ||--o{ OPERATION : "log of"
    OPERATION ||--|| PROVENANCE_EVENT : "generates (1:1)"
    ASSET ||--o{ ISSUE : "flagged by"
    ISSUE_TYPE ||--o{ ISSUE : classifies

    USER {
      bigint id PK
      text display_name
      timestamptz created_at
    }
    ASSET {
      bigint id PK
      bigint owner_id FK
      bigint asset_type_id FK
      text kind "whisky | rum"
      text slug UK
      text title
      text poetry
      text photo_url
      boolean is_public
      timestamptz created_at
    }
    ASSET_TYPE {
      bigint id PK
      text name UK
      text kind "whisky | rum"
    }
    ASSET_TYPE_MARKET_HISTORY {
      bigint id PK
      bigint asset_type_id FK
      date as_of
      numeric price_index
    }
    TAG {
      bigint id PK
      text name UK
    }
    ASSET_TAG {
      bigint asset_id FK
      bigint tag_id FK
    }
    WAREHOUSE {
      bigint id PK
      text name
    }
    LOCATION {
      bigint id PK
      bigint warehouse_id FK
      int rack
      int row_idx
      int col_idx
      bigint asset_id FK "nullable"
    }
    OPERATION {
      bigint id PK
      bigint asset_id FK
      text type "fill | disgorge | sample | regauge | re_rack"
      jsonb payload
      timestamptz at
    }
    PROVENANCE_EVENT {
      bigint id PK
      bigint operation_id FK UK
      bigint asset_id FK
      text summary
      timestamptz at
    }
    ISSUE_TYPE {
      bigint id PK
      text name UK
      text description
      text severity
    }
    ISSUE {
      bigint id PK
      bigint asset_id FK
      bigint issue_type_id FK
      text detail
      timestamptz raised_at
      timestamptz resolved_at "nullable"
    }
```

## Out of scope (v1)

- Live market-data ingestion. Seeded `asset_type_market_history` only.
- Real auth. Stub identity per TASK-000 contract.
- Async monitoring (LPA / bulk-drop scheduler). See blocked TASK-013.
- Editing `provenance_event` directly. Always derived from `operation`.
