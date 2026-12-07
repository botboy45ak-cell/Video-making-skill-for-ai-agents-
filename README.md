# Video making skill for AI coding agents

A complete, end-to-end **skill file + working pipeline** that lets a coding agent
(Claude Code, Cursor, Codex, Gemini CLI, or any agent with shell + file tools)
produce a polished video **entirely through code** — script, voiceover, captions,
motion graphics, render, QA, and a publish pack. No timeline editor, no manual
editing, no stock-footage hunting required.

```
brief.json → script.json → voiceover + word timings → captions
           → Remotion composition → MP4 → QA report → publish pack
```

## What's in here

| Path | Purpose |
|------|---------|
| **`SKILL.md`** | The skill file an agent loads. Golden rules, the 8 stages, formats, guardrails. |
| `references/pipeline.md` | Stage-by-stage spec + JSON schemas (`brief`, `script`, `words`, `props`). |
| `references/remotion-patterns.md` | Component recipes: kinetic titles, karaoke, charts, code demos, maps… |
| `references/audio.md` | TTS providers, music, ducking, loudness targets (LUFS). |
| `references/captions.md` | Caption styles, safe zones, chunking, SRT/VTT. |
| `references/providers.md` | Optional paid APIs, env vars, and guaranteed free fallbacks. |
| `references/qa.md` | Definition of done + automated checks + defect→fix table. |
| `scripts/pipeline.py` | Orchestrator: `check`, `plan`, `scaffold`, `build`, `all`. |
| `scripts/tts.py` | Free neural voiceover (Edge TTS) with word timings + silent fallback. |
| `scripts/captions.py` | Word timings → SRT + VTT + karaoke JSON + transcript. |
| `scripts/music.py` | Procedural royalty-free music bed (no samples, no license risk). |
| `scripts/qa.py` | Automated QA: decode, resolution, fps, audio, loudness, captions → `qa.md`. |
| `templates/remotion-starter/` | Working Remotion project: 7 visual components, captions, thumbnail. |
| `examples/60s-explainer/` | Fully rendered reference video + every intermediate artifact. |

## Quick start

```bash
# 1. read the skill (agents: load this into context)
cat SKILL.md

# 2. scaffold a project from a brief
python3 scripts/pipeline.py all \
  --brief examples/60s-explainer/brief.json \
  --script examples/60s-explainer/script.json \
  --out my-video

# 3. install and render
cd my-video
npm install
python3 ../scripts/tts.py --script script.json --out public/audio/voiceover.wav --words words.json
python3 ../scripts/captions.py --words words.json --out public/captions
python3 ../scripts/pipeline.py build --script script.json --words words.json \
  --captions --captions-file public/captions/captions.json --out props.json
npx remotion render src/index.ts MainVideo out/video.mp4 --props=props.json
python3 ../scripts/qa.py --video out/video.mp4 --script script.json --brief brief.json
```

Requires Node 18+, Python 3.10+, and FFmpeg on PATH (Remotion bundles its own
FFmpeg for rendering; the Python steps use yours).

## Reference render

`examples/60s-explainer/preview.mp4` — 1920×1080, 30 fps, 57 s, karaoke captions,
procedural music, QA passing. The same `props.json` re-renders to 1080×1920 for
Shorts/Reels/TikTok without touching the components:

| Preview (16:9) | Vertical (9:16) |
|---|---|
| `examples/60s-explainer/contact-sheet.png` | `examples/60s-explainer/preview-9x16.png` |

## Design principles

1. **Code is the edit.** Every change is a diff to JSON or a React component, then a re-render.
2. **Deterministic.** Frames are pure functions of frame number + props — same input, same pixels.
3. **Local-first.** Every paid provider (ElevenLabs, Pexels, Whisper) has a free fallback, so a missing key never blocks a render.
4. **Verified, not assumed.** `qa.py` fails the build on silent audio, wrong format, black frames, or <95% caption coverage.
5. **Honest output.** AI-generated visuals are disclosed; no voice cloning; no copyrighted music.

## Licensing

Repo code is MIT (see `LICENSE`). Remotion itself requires a company license for
teams above its free tier — check before commercial use. Generated audio is
synthesized locally; stock/AI assets keep their own licenses (record them in
`assets/manifest.json`).
