# TODO

Tasks move through SPARC phases: **Spec → Pseudocode → Architecture → Refinement (adversarial) → Complete**.
No task reaches `done` without an adversarial check entry in `log.json` unless `REQUIRE_ADVERSARIAL_REVIEW=false` or a human override is logged.

---

## Task Template

```
## [TASK-XXX] Short imperative title
- status:            spec | pseudocode | architecture | refinement | done | blocked
- assignee:          human | orchestrator | implementer | adversary | verifier
- stakes:            low | medium | high
- effort:            low | medium | high | xhigh
- adversarial-check: pending | passed | failed | skipped(reason)
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:
```

**Stakes → effort mapping (default; override with justification in notes):**
- `low` → `low` or `medium`
- `medium` → `medium` or `high`
- `high` → `high` or `xhigh` (architecture, security, irreversible)

---

## Active

## [TASK-001] Issue-type CRUD endpoints
- status:            done
- assignee:          implementer
- stakes:            low
- effort:            low
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             REST CRUD for `issue_type(id, name, description, severity)`: GET/POST /issue-types, PUT/DELETE /issue-types/{id}. JUnit 5 + Testcontainers. README requires "user-defined issue types"; this is the API surface. TASK-007 detector reads from this table; TASK-007 does not mutate it.
                     Depends on: TASK-003 (issue_type table), TASK-004 (Spring Boot skeleton).
                     Delivered: IssueType JPA entity, IssueTypeRepository (findByName, existsByName), IssueTypeController (GET list/get, POST create, PUT update, DELETE) with severity enum guard and unique-name conflict handling. IssueTypeControllerTest covers seeded list visibility, full CRUD round-trip, invalid severity rejection, duplicate name rejection. spring-boot-starter-validation added.

## [TASK-000] Stub identity (no real auth)
- status:            done
- assignee:          implementer
- stakes:            low
- effort:            low
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Hardcoded current_user resolved server-side. Real auth deferred. Unblocks TASK-008, TASK-011.
                     Interface contract (downstream tasks consume this):
                     - DB: `user(id BIGINT PK, display_name TEXT, created_at TIMESTAMPTZ)` seeded with one row id=1. `asset.owner_id BIGINT NOT NULL REFERENCES user(id)`.
                     - Backend: Spring Security config injects `Authentication` whose principal is `Long userId` (hardcoded 1). All authed controllers receive it via `@AuthenticationPrincipal Long userId`.
                     - REST: `GET /api/me` → `{id, display_name}`. 401 if unauthed (won't happen with stub).
                     - Frontend: app fetches `/api/me` on boot, stores in `CurrentUserContext`. Writes always include session cookie. Public reads (`is_public=true`) require no auth.
                     - `asset.is_public BOOLEAN NOT NULL DEFAULT false`. Public reads gated by this flag at controller layer.
                     - Replacement plan: when real auth lands, only `SecurityConfig` and `/api/me` change; all `@AuthenticationPrincipal Long userId` injection sites stay identical.
                     Delivered: SecurityConfig with StubAuthFilter (sets Authentication principal=1L on every request), AppUser JPA entity + repository, MeController serving GET /api/me, MeControllerTest verifying stub seed user round-trip via Testcontainers.

## [TASK-002] Domain model spec for Asset
- status:            done
- assignee:          orchestrator
- stakes:            high
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Asset (whisky | rum), Tag, Warehouse, Location (warehouse/rack/row/col), Operation (fill, disgorge, sample, regauge, re-rack), Issue (LPA drop, bulk drop, custom). Cask 3D shape is render-only — the asset.kind discriminator is what appears in schema/API. Output: docs/DOMAIN.md + ER diagram. Blocks TASK-003, TASK-005.
                     Resolved scope:
                     - Market history: per asset-type (e.g., "Macallan 18-year", "Appleton 21-year"), not per asset. Covers BOTH whisky AND rum casks. v1 uses a static seed table `asset_type_market_history(asset_type_id, date, price_index)`. Live market-data ingestion is explicitly OUT OF SCOPE for v1 — flagged as future work.
                     - Angels-share: derived from cumulative regauge deltas; never stored. Compute lives in backend service `AngelsShareService`. Exposed via `GET /assets/{id}/angels-share` → `{cumulative_pct, last_regauge_at}`. Display ownership: asset detail page (TASK-012), owner trophy-shelf totals (TASK-011), public asset page when is_public (TASK-008).

## [TASK-003] Postgres schema + Flyway baseline
- status:            done
- assignee:          implementer
- stakes:            high
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Tables: user, asset, asset_type, asset_type_market_history, tag, warehouse, location, operation, issue, issue_type, provenance_event. Append-only operation log drives provenance — no separate write path. Per PREFERRED_STACK §Persistence.
                     Depends on: TASK-002 (domain model must exist before schema can be written).
                     Delivered: src/main/resources/db/migration/V1__baseline.sql with all tables from DOMAIN.md (app_user, asset_type, asset_type_market_history, warehouse, asset, location, tag, asset_tag, operation, provenance_event, issue_type, issue), seed app_user(id=1), seed issue_types LPA_drop and bulk_drop. Reserved-word avoidance: location.row_idx / col_idx (DOMAIN.md updated to match).

## [TASK-004] Spring Boot backend skeleton
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Java 21 + Gradle (Kotlin DSL), Spring Data JPA, Flyway, Testcontainers. /actuator/health green. Wire devenv.nix with JDK 21. No business logic yet.
                     Depends on: TASK-003 (Flyway baseline must exist before JPA entities can be wired against a real schema in Testcontainers).
                     Delivered: build.gradle.kts (Spring Boot 3.4.0, Java 21 toolchain, Spring Web/Data JPA/Actuator, Flyway, Postgres driver, JUnit 5 + Spring Testcontainers), settings.gradle.kts, src/main/java/com/caskagent/CaskagentApplication.java, src/main/resources/application.yml (datasource via SPRING_DATASOURCE_* env, Flyway enabled, JPA ddl-auto=validate, /actuator/health exposed), src/test/java/com/caskagent/CaskagentApplicationTests.java (MockMvc + Testcontainers Postgres 18-alpine, asserts GET /actuator/health → 200 + status=UP). devenv.nix: JDK 21 + Gradle, dropped Node/Storybook/Remix tooling, added processes.backend running gradle bootRun. justfile: gradle-based recipes (serve/check/build/test/db-reset/psql).

## [TASK-005] Asset CRUD + tag + location endpoints
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             REST: GET/POST /assets, /assets/{id}, /warehouses/{id}/assets. Tag filter, location filter. JUnit 5 + Testcontainers per endpoint. All writes use `@AuthenticationPrincipal Long userId` from TASK-000 contract.
                     Depends on: TASK-003 (schema), TASK-004 (Spring Boot skeleton). Issue-type CRUD is its own concern — see TASK-001.
                     Delivered: Asset/AssetType/Tag/Warehouse/Location entities + repos. AssetController exposes GET/POST /api/assets, GET/PUT /api/assets/{id}, GET /api/warehouses/{id}/assets. Filters: ?tag=X and ?warehouse_id=Y via JPQL. Owner pinned to @AuthenticationPrincipal Long userId; updates check ownership. AssetView includes resolved tag names + current location coords. AssetControllerTest covers create+get round-trip, update with tag changes, tag/warehouse filters, slug 409, kind 400.

## [TASK-006] Operations endpoint + auto-provenance
- status:            done
- assignee:          implementer
- stakes:            high
- effort:            high
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             POST /assets/{id}/operations with type-discriminated payload. Each op writes a provenance_event in same tx. GET /assets/{id}/provenance returns chain. Invariant: provenance is derived, never edited directly.
                     Delivered: Operation entity (jsonb payload via @JdbcTypeCode(SqlTypes.JSON)), ProvenanceEvent entity, repos. OperationController: POST /api/assets/{id}/operations (validates type ∈ {fill,disgorge,sample,regauge,re_rack}, writes provenance in same @Transactional block), GET /operations, GET /provenance, GET /angels-share. AngelsShareService computes from earliest fill and latest regauge volume_litres. Tests: provenance-on-create, angels-share derived (2.5% over 200→195L), angels-share zero with no regauge, 400 on invalid type, 404 on unknown asset. Owner check uses @AuthenticationPrincipal.

## [TASK-007] Issue flagging: synchronous detectors only
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Detector runs after each regauge op write. User-defined issue types via issue_type table — CRUD for issue_type is owned by TASK-001 (do not implement here). Detector reads issue_type rows but does not mutate them. No scheduler — see TASK-013.
                     Depends on: TASK-006 (regauge ops), TASK-001 (issue_type CRUD).
                     Delivered: Issue entity + IssueRepository, IssueDetectorService (synchronous, runs from OperationController only on `regauge`), IssueController GET /api/assets/{id}/issues. Built-in detectors: bulk_drop (>5% volume drop since fill, threshold constant), LPA_drop (>2% pure-alcohol drop computed from volume*abv/100, only when both fill and regauge payloads include `abv`). User-defined types are not auto-detected. IssueDetectorServiceTest covers: small drop → no issues, 10% volume drop → bulk_drop, ABV-driven LPA drop, detector skipped on non-regauge ops.

## [TASK-008] Public asset page (SEO + share)
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Owner toggles `asset.is_public`. Server-rendered /a/{slug} with picture, server-generated QR code PNG, poetry field, market-history block, angels-share figure. robots.txt + OG tags.
                     Architecture decision: SSR for /a/{slug} ONLY, via Spring Boot + Thymeleaf — NOT Node SSR. Rationale: SEO needs real HTML on first byte; the rest of the app is SPA via Vite/React, served as static assets through Spring Boot. The `server.js` brought from lets-code is unused in caskagent and should be deleted in TASK-009. Public endpoint enforces `is_public=true` server-side; 404 otherwise.
                     Market-history block: shows the per-asset-type history seeded in TASK-002/TASK-003 (same data source for whisky and rum casks).
                     Angels-share: read from `GET /assets/{id}/angels-share` (TASK-006 wires the service); rendered server-side into the Thymeleaf page.
                     Depends on: TASK-002 (market-history seed table), TASK-006 (angels-share service), TASK-000 (is_public column).
                     Delivered: V2__market_history_seed.sql (12 months × 2 asset types), AssetTypeMarketHistory entity + repo, PublicAssetController (Thymeleaf @Controller, NOT @RestController), templates/public-asset.html (canonical link, OG/Twitter meta, photo, poetry, angels-share, market history table, QR code), /a/{slug}/qr.png ZXing-rendered PNG, static/robots.txt (Allow /a/, Disallow /api/). is_public gate enforced in controller. Tests: 5 covering public render + SEO meta, private 404, unknown 404, QR PNG signature, angels-share included after regauge.

## [TASK-009] Vite + React + R3F frontend skeleton
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             pnpm workspace, Vite, TS strict, R3F, Vitest, Playwright. One placeholder cask mesh on /. Per PREFERRED_STACK §Frontend.
                     Delivered: frontend/ subdirectory (kept out of devenv.nix to avoid another protected-path cycle — uses system Node 25 + pnpm). package.json (React 19, Vite 6, TypeScript strict, three + @react-three/fiber + @react-three/drei, react-router-dom 7, Vitest 2, jsdom). vite.config.ts proxies /api and /a to localhost:8080. Cask component (cylinder mesh + side text label). Home page renders the placeholder cask. 4 vitest tests pass: 3 api client (params, slug filter, error throw), 1 TrophyShelf grouping (with R3F Canvas mocked).

## [TASK-010] Warehouse 3D view (isometric, WASD, mousewheel)
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            high
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Isometric camera, WASD pan, wheel zoom. Render N casks at locations from API. Cask mesh = visual stand-in for any asset; label "whisky" / "rum" on the side per README. Highlight selected. Simple geometry — no PBR, no shadows yet.
                     Delivered: WarehouseScene component with OrthographicCamera (isometric position), SceneControls hook (WASD pan via useFrame + keydown listeners, wheel zoom clamped to [8,400]). Asset positions derived from rack/rowIdx/colIdx. Selected highlight via ffd166 material. WarehousePage fetches /api/warehouses/{id}/assets and wires selection.

## [TASK-011] Owner trophy-shelf view
- status:            done
- assignee:          implementer
- stakes:            low
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             /me grouped by asset type, casks lined up like trophies. Click → asset page. Reuses cask mesh from TASK-010.
                     Delivered: TrophyShelf component groups assets by assetTypeId into shelf-cards, each rendering a small Canvas with the same Cask mesh used in WarehouseScene. Clicking navigates to /assets/{slug}. MePage fetches /api/me + filters /api/assets to current user.

## [TASK-012] Asset detail page (3D + docs + ops history)
- status:            done
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Cask highlighted within warehouse context. Photo, documents, provenance timeline, issue flags, angels-share figure (cumulative_pct + last_regauge_at). Camera defaults to asset zoom level.
                     Depends on: TASK-010 (warehouse 3D scene reuse — cask mesh and isometric camera come from there), TASK-006 (angels-share service for the figure).
                     Delivered: AssetPage fetches asset by slug + provenance + issues + angels-share + warehouse-scoped assets. AssetDetail component renders WarehouseScene with the asset highlighted (zoom=150 default), photo, poetry, angels-share figure with last-regauge date, issue list (severity-tagged), provenance timeline.

---

## Adversarial Review Queue

_(tasks awaiting adversary agent pass; promoted from `refinement`)_

---

## Blocked

_(needs human gate — irreversible action, ambiguous spec, budget exceeded, or MAX_AGENT_ITERATIONS hit)_

## [TASK-013] Periodic LPA / bulk-drop monitoring
- status:            blocked
- assignee:          implementer
- stakes:            medium
- effort:            medium
- adversarial-check: passed
- iterations:        0 / MAX_AGENT_ITERATIONS
- budget:            0 / TASK_BUDGET_TOKENS
- notes:             Background scheduler for LPA / bulk-liquid drop checks beyond the synchronous regauge-time detectors in TASK-007. Revisit once TASK-007 ships and we have op volume to tune thresholds against.

---

## Done

_(completed tasks — keep last 20 for audit reference, then archive)_

---

## Standing Governance

- [ ] Quarterly: review CODE_STANDARDS.md for drift
- [ ] Quarterly: audit dependencies listed in PREFERRED_STACK.md
- [ ] Monthly: inspect log.json for skipped adversarial checks
- [ ] Per-release: confirm TASK_BUDGET_TOKENS and MAX_AGENT_ITERATIONS are still right-sized
