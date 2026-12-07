#!/usr/bin/env bash
# Smoke test: verifies the pipeline up to (but not including) the browser render.
# Safe in CI — no browser, no network, no API keys required.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(dirname "$here")"
py="${PYTHON:-python3}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "== 1. validate example script"
"$py" "$here/pipeline.py" check --script "$root/examples/60s-explainer/script.json"

echo "== 2. plan"
"$py" "$here/pipeline.py" plan --script "$root/examples/60s-explainer/script.json" | tail -3

echo "== 3. scaffold + tts(fallback) + captions + build"
"$py" "$here/pipeline.py" all \
  --brief "$root/examples/60s-explainer/brief.json" \
  --script "$root/examples/60s-explainer/script.json" \
  --out "$tmp/project" >/dev/null

echo "== 4. assert artifacts"
for f in script.json words.json props.json public/captions/captions.srt \
         public/captions/captions.vtt public/captions/captions.json; do
  [[ -s "$tmp/project/$f" ]] || { echo "MISSING: $f"; exit 1; }
done
"$py" - "$tmp/project/props.json" <<'PY'
import json, sys
p = json.load(open(sys.argv[1]))
assert p["scenes"], "no scenes"
assert p["meta"]["durationInFrames"] > 0, "zero duration"
assert p["captionWords"], "no caption words inlined"
total = sum(s["durationInFrames"] for s in p["scenes"])
assert abs(total - p["meta"]["durationInFrames"]) < 60, "scene sum != duration"
print(f"   props ok: {len(p['scenes'])} scenes, {p['meta']['durationInFrames']} frames, "
      f"{len(p['captionWords'])} caption words")
PY

echo "== 5. music bed"
"$py" "$here/music.py" --duration 3 --out "$tmp/bed.wav" >/dev/null
[[ -s "$tmp/bed.wav" ]] || { echo "MISSING music bed"; exit 1; }

echo "== 6. qa sign-off on missing file (must fail loudly)"
if "$py" "$here/qa.py" --video "$tmp/nope.mp4" --out "$tmp/qa.md" >/dev/null 2>&1; then
  echo "qa.py should have failed on a missing file"; exit 1
fi

echo
echo "SMOKE PASS"
