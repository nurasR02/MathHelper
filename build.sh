#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# quarto fails on an empty render list
if compgen -G '0*/*.qmd' >/dev/null; then quarto render; fi
if [ -f tests/test_trig.js ]; then node tests/test_trig.js; fi
