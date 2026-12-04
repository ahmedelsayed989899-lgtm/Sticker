#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
node --test tests/*.test.js
while IFS= read -r -d '' file; do node --check "$file"; done < <(find src native-plugins/soundsticker/src tests -name '*.js' -print0)
echo "Source checks passed. This does not compile the Android/Kotlin project."
