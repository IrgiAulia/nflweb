#!/usr/bin/env bash
# Replace Git LFS pointers with the real objects before `next build`.
# Vercel's build checkout may not fetch LFS automatically; the media CDN serves
# the same objects by commit/branch.
set -euo pipefail

SHA="$(git rev-parse HEAD 2>/dev/null || echo main)"

if command -v git-lfs >/dev/null 2>&1; then
  git lfs pull || true
fi

while IFS= read -r f; do
  rel="${f#./}"
  if head -c 200 "$f" | grep -q 'version https://git-lfs'; then
    curl -fsSL -o "$f" "https://media.githubusercontent.com/media/IrgiAulia/nflweb/$SHA/$rel"
  fi
done < <(grep -rl --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.next '^version https://git-lfs' .)