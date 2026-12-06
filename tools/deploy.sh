#!/usr/bin/env bash
# Deploy the site (NOT run during import). Stages a copy without repo-only files so docs/tools/README are not published.
# Needs CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID in the environment (never commit them).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"
tar -C "$ROOT" --exclude=./.git --exclude=./docs --exclude=./tools --exclude=./README.md --exclude=./.gitignore \
    --exclude=./node_modules --exclude=./.wrangler -cf - . | tar -C "$STAGE" -xf -
cd "$STAGE"
npx wrangler pages deploy . --project-name xmasgift --branch "${BRANCH:-main}" --commit-dirty=true
