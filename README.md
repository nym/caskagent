# Always Maturing — Whisky & Cask Storage

Dashboard for owners of maturing high-grade whisky and rum casks. Each cask is
tracked as a discrete asset across a fictional warehouse network, with full
operational history and a public "brag page" for owners who want one.

---

## What it does

- **Asset tracking** — every cask is a record with type, supplier, distillery,
  custom tags, and a precise warehouse / rack / row / column location.
- **Operations log** — fill, disgorge, sample, regauge, re-rack. Each op writes
  a provenance event in the same transaction; the chain-of-custody assembles
  itself.
- **Issue flagging** — synchronous detectors (LPA drop, bulk-liquid drop) run
  after every regauge, plus user-defined issue types via CRUD.
- **Loss analysis** — derived "angels' share" computed from regauge deltas, never
  stored.
- **Public asset pages** — owners can flip `is_public=true` and get a
  server-rendered `/a/{slug}` page with photo, QR code, poetry, market history
  for the asset type, and the angels'-share figure. SEO-ready (real HTML on first
  byte, OG tags, robots.txt).
- **3D views** — isometric warehouse view (WASD pan, mousewheel zoom) and an
  owner trophy-shelf view, both built on react-three-fiber. Cask geometry is a
  simple cylinder with a side label.

---

## Stack

- **Backend** — Java 21, Spring Boot 3.4, Spring Data JPA, Flyway, Testcontainers
- **Database** — PostgreSQL 18 + pgvector
- **Frontend** — React 19, Vite 6, TypeScript (strict), three.js + R3F, Vitest, Playwright
- **SSR** — Thymeleaf for `/a/{slug}` only; the rest is SPA served as static assets
- **Build / dev env** — devenv (Nix), direnv, just, treefmt

See [`PREFERRED_STACK.md`](PREFERRED_STACK.md) for the full rationale.

---

## Quick start

```bash
direnv allow                 # devenv activates, all tools land on PATH
cp .env.example .env         # fill any project secrets (none required today)
just serve                   # gradle bootRun — backend + Postgres via process-compose
just test                    # gradle test (unit + Testcontainers)
```

Frontend lives in `frontend/` and uses system Node + pnpm (kept out of devenv on
purpose):

```bash
cd frontend && pnpm install && pnpm dev
```

Full bootstrap and troubleshooting in [`SETUP.md`](SETUP.md). Editor / MCP /
Claude Code setup in [`VSCODE_SETUP.md`](VSCODE_SETUP.md).

---

## Common tasks

| Command          | What it does                                              |
| ---------------- | --------------------------------------------------------- |
| `just`           | `check test` — compile + unit tests                       |
| `just serve`     | Run backend (gradle bootRun) with Postgres                |
| `just test`      | Backend test suite                                        |
| `just e2e`       | Playwright e2e (requires `serve` + one-time `seed`)       |
| `just seed`      | Bulk-load 1,001,000 cask fixtures                         |
| `just psql`      | Interactive psql against `$DATABASE_URL`                  |
| `just db-reset`  | Wipe local Postgres state (prompts for confirmation)      |
| `just fmt`       | Format via treefmt                                        |
| `just lint`      | `treefmt --ci` (no writes)                                |

---

## Architecture

- Domain model + ER diagram: [`docs/DOMAIN.md`](docs/DOMAIN.md)
- Append-only `operation` log drives `provenance_event` in the same transaction
  — there is no separate provenance write path.
- Stub auth: every authed request resolves to `userId=1` via `StubAuthFilter`.
  Real auth is a future swap of `SecurityConfig` + `/api/me` only; downstream
  `@AuthenticationPrincipal Long userId` injection sites stay identical.
- Public reads gated by `asset.is_public` at the controller layer.

---

## Governance

This repo runs under the contracts in [`CODE_STANDARDS.md`](CODE_STANDARDS.md),
[`BEST_PRACTICES.md`](BEST_PRACTICES.md), and [`PREFERRED_STACK.md`](PREFERRED_STACK.md).
Active task state lives in [`TODO.md`](TODO.md). Hooks installed by the
`workflow` plugin enforce destructive-command blocks, protected-path guards, and
adversarial-check gates before any task reaches `done`.
