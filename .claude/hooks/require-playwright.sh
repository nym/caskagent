#!/usr/bin/env bash
# Stop: block finalization if implementation files changed without a Playwright e2e
# spec being added or updated. Enforces the rule "every change ships with an e2e
# test demonstrating the feature working".
#
# Implementation paths watched:
#   src/main/java/**
#   frontend/src/{components,pages,api}/**
# E2e path required:
#   frontend/e2e/**
set -euo pipefail

input=$(cat)

# Avoid recursion if a stop_hook is already active.
already=$(printf '%s' "$input" | jq -r '.stop_hook_active // false')
if [ "$already" = "true" ]; then exit 0; fi

root="${CLAUDE_PROJECT_DIR:-$PWD}"
cd "$root" 2>/dev/null || exit 0

# No git repo → nothing reliable to diff against; skip.
if ! git rev-parse --git-dir >/dev/null 2>&1; then
  exit 0
fi

# Combined working-tree changes: tracked-modified, staged, and untracked.
changes=$(
  {
    git diff  --name-only HEAD 2>/dev/null || true
    git diff  --name-only --cached 2>/dev/null || true
    git ls-files --others --exclude-standard 2>/dev/null || true
  } | sort -u
)

if [ -z "$changes" ]; then
  exit 0
fi

impl=$(printf '%s\n' "$changes" | grep -E '^(src/main/java/|frontend/src/(components|pages|api)/)' || true)
e2e=$(printf '%s\n'  "$changes" | grep -E '^frontend/e2e/' || true)

if [ -n "$impl" ] && [ -z "$e2e" ]; then
  jq -n --arg files "$impl" \
    '{decision: "block",
      reason: ("Stop gate: implementation changed but no Playwright e2e (frontend/e2e/**) was added or updated. Add or update an e2e spec demonstrating the feature, then retry.\n\nImplementation files this turn:\n" + $files)}'
  exit 0
fi

exit 0
