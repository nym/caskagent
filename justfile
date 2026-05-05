_default:
    @just check test

# ------------------------------------------------------------------------------
# Development

# Run the Spring Boot backend
[group('dev')]
serve:
    gradle bootRun

# Format project source files
[group('dev')]
fmt:
    treefmt

# Lint project source files
[group('dev')]
lint:
    treefmt --ci --quiet

# ------------------------------------------------------------------------------
# Release

# Compile sources (no execution)
[group('release')]
check:
    gradle compileJava compileTestJava

# Build a runnable jar
[group('release')]
build:
    gradle bootJar

# ------------------------------------------------------------------------------
# Test

# Run project test suite
[group('test')]
test:
    gradle test

# Run Playwright e2e suite (requires `just serve` running in another terminal,
# and `just seed` to have been run at least once for the data fixtures).
[group('test')]
e2e:
    cd frontend && pnpm exec playwright test

# ------------------------------------------------------------------------------
# Database

# Start an interactive psql session
[group('db')]
psql:
    psql "$DATABASE_URL"

# Seed the dev DB with 1,001,000 casks (regions, distilleries, orgs, customers,
# warehouses, locations, fills, regauges). Single-transaction bulk load.
[group('db')]
seed:
    psql "$DATABASE_URL" -f scripts/seed-million.sql

# Remove project PostgreSQL state
[group('db')]
db-reset:
    #!/usr/bin/env zsh
    dir=".devenv/state/postgres"
    [[ ! -d "$dir" ]] && exit

    echo -n "{{ BOLD }}Are you sure you want to delete {{ YELLOW }}${dir}{{ NORMAL }}{{ BOLD }}? (y/N): {{ NORMAL }}"
    read response

    if [[ "$response" =~ ^[Yy]$ ]]; then
        rm -r .devenv/state/postgres/
        echo >&2 "🔥 PostgreSQL state deleted."
    fi
