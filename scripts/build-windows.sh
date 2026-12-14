#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/check-env.sh
for tool in cargo-xwin makensis clang; do command -v "$tool" >/dev/null || { echo "Falta $tool"; exit 1; }; done
arch="${1:-x86_64}"
case "$arch" in x86_64|aarch64) target="$arch-pc-windows-msvc" ;; *) echo 'Uso: build-windows.sh [x86_64|aarch64]'; exit 2 ;; esac
if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
npm run check
npm run test
npm run build -- --runner cargo-xwin --target "$target" --bundles nsis
printf 'Artefactos esperados: src-tauri/target/%s/release/bundle/\n' "$target"
