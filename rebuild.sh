#!/usr/bin/env bash
# Rebuild Kawatodo and install into /Applications.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

APP_SRC="$ROOT/release/mac-arm64/Kawatodo.app"
APP_DST="/Applications/Kawatodo.app"

echo "→ Building Kawatodo…"
npm run dist

if [[ ! -d "$APP_SRC" ]]; then
  echo "✗ Build succeeded but app not found at: $APP_SRC" >&2
  exit 1
fi

echo "→ Installing into /Applications…"
if [[ -d "$APP_DST" ]]; then
  rm -rf "$APP_DST"
fi
cp -R "$APP_SRC" "$APP_DST"

echo "→ Clearing Gatekeeper quarantine…"
xattr -cr "$APP_DST"

echo "✅ Kawatodo rebuilt and installed — open it from Spotlight"
