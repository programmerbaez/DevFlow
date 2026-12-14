#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin ]] || { echo 'Requiere macOS'; exit 1; }
bash scripts/check-env.sh
export MACOSX_DEPLOYMENT_TARGET=12.0
case "${1:-native}" in
  native) target="$(uname -m)-apple-darwin"; if [[ "$target" == arm64-apple-darwin ]]; then target=aarch64-apple-darwin; fi ;;
  x86_64|aarch64) target="$1-apple-darwin" ;;
  *) echo 'Uso: build-macos.sh [native|x86_64|aarch64]'; exit 2 ;;
esac
if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
npm run check
npm run test
npm run build -- --target "$target" --bundles app,dmg
printf 'Artefactos esperados: src-tauri/target/%s/release/bundle/\n' "$target"
