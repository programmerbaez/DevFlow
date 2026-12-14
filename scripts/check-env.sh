#!/usr/bin/env bash
set -euo pipefail
printf 'DevFlow | diagnóstico de entorno\n'
uname -sm
missing=0
for tool in node npm rustc cargo; do
  if command -v "$tool" >/dev/null 2>&1; then "$tool" --version; else printf 'Falta: %s\n' "$tool"; missing=1; fi
done
if [[ "$(uname -s)" == Darwin ]]; then
  sw_vers
  xcode-select -p || missing=1
  xcrun --show-sdk-version || missing=1
fi
if command -v node >/dev/null; then node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<18||(a===18&&b<18)){console.error("Node 18.18+ requerido");process.exit(1)}' || missing=1; fi
exit "$missing"
