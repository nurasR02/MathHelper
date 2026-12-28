#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# quarto fails on an empty render list
if compgen -G '[01]*/*.qmd' >/dev/null; then quarto render; fi
for test in tests/test_*.js; do
  if [ -f "$test" ]; then node "$test"; fi
done
