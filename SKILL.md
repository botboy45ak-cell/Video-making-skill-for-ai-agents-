---
name: video-making
description: End-to-end programmatic video production for coding agents. Generate polished videos entirely through code (Remotion + FFmpeg + Python) — script, voiceover, captions, motion graphics, render, QA, and publish pack — with no manual editing. Use when the user asks to make, generate, create, render, or automate a video, explainer, short, reel, TikTok, ad, slideshow, or motion-graphics piece, or to build a video pipeline / video skill for AI agents.
---

# Video Making Skill

Produce a finished, polished video **entirely through code**. No timeline editor, no manual cuts. Every stage is a file, a script, or a React component that an agent can write, run, and verify.

## Golden rules

1. **Code is the edit.** Never ask the user to edit video by hand. Change code or JSON and re-render.
2. **One source of truth.** `script.json` drives narration, on-screen text, captions, and timing. Never duplicate copy across files.
3. **Deterministic first.** Default stack is free/local (Edge TTS, Remotion, FFmpeg). Paid APIs are optional plugins — see `references/providers.md`.
4. **Verify every stage.** Run QA (`scripts/qa.py`) before calling a video done. A render that exists is not a render that is correct.
5. **Render fast, iterate.** Preview with a short composition / low-res render before the full 1080p render.

## Pipeline (8 stages)

| # | Stage | Input → Output | Tool |
|---|-------|----------------|------|
| 1 | **Brief** | idea → `brief.json` | Agent writes it |
| 2 | **Script** | brief → `script.json` (scenes, narration, on-screen text) | Agent writes it |
| 3 | **Voiceover** | script → `voiceover.wav` + `words.json` (word timings) | `scripts/tts.py` (Edge TTS) |
| 4 | **Assets** | script → `assets/` (images, music, SFX) | Stock/AI providers, or `scripts/music.py` |
| 5 | **Captions** | words → `captions.srt/.vtt` + karaoke JSON | `scripts/captions.py` |
| 6 | **Composition** | script + assets → Remotion components | `templates/remotion-starter/` |
| 7 | **Render** | components → `out/video.mp4` (+ thumbnail) | Remotion CLI + FFmpeg |
| 8 | **QA + Publish pack** | video → checks + title/description/tags/thumbnail | `scripts/qa.py` |

Full stage spec + JSON schemas: `references/pipeline.md`.

## Quick workflow

```bash
# 0. Copy the starter template into a new project
cp -r templates/remotion-starter my-video && cd my-video
npm install

# 1. Write brief.json + script.json (follow references/pipeline.md schemas)
#    Or generate a starter script from a brief:
python3 ../scripts/pipeline.py --brief ../examples/60s-explainer/brief.json --dry-run

# 2. Voiceover + music + captions
#    (free Edge TTS; falls back to a silent track + estimated timings)
pip install -r ../scripts/requirements.txt
python3 ../scripts/tts.py --script script.json --out public/audio/voiceover.wav --words words.json
python3 ../scripts/music.py --duration 58 --out public/music/bed.wav --mood tech
python3 ../scripts/captions.py --words words.json --out public/captions

# 3. Preview in the browser (Remotion Studio) and render
npx remotion studio
npx remotion render src/index.ts MainVideo out/video.mp4 --props=props.json

# 4. QA
python3 ../scripts/qa.py --video out/video.mp4 --script script.json
```

## Platform → format decision

| Platform | Resolution | FPS | Duration | Captions |
|----------|-----------|-----|----------|----------|
| YouTube (long) | 1920×1080 | 30 | 3–15 min | Burned-in + SRT sidecar |
| YouTube Shorts / Reels / TikTok | 1080×1920 | 30 | 15–60 s | Burned-in karaoke, big type |
| LinkedIn / X | 1080×1080 or 1920×1080 | 30 | 30–90 s | Burned-in |
| Product demo / ad | 1920×1080 | 30 | 15–30 s | Optional |

Set `width`/`height`/`fps` in the Remotion `Composition` and keep all text inside the safe zone (`references/captions.md`).

## File map

- `SKILL.md` — this file (always loaded)
- `references/pipeline.md` — stage-by-stage spec + `brief.json` / `script.json` / `words.json` schemas
- `references/remotion-patterns.md` — component patterns (kinetic captions, charts, code demos, maps…)
- `references/audio.md` — TTS providers, music, loudness (LUFS), mixing
- `references/captions.md` — caption styles, safe zones, SRT/VTT
- `references/providers.md` — API keys, free tiers, fallbacks (stock, AI images, TTS)
- `references/qa.md` — QA checklist + automated checks
- `scripts/pipeline.py` — orchestrator: brief → script → plan → render props
- `scripts/tts.py` — Edge TTS wrapper with word timings (+ silent fallback)
- `scripts/music.py` — procedural royalty-free music bed (no samples, no license risk)
- `scripts/captions.py` — words → SRT/VTT + karaoke JSON
- `scripts/qa.py` — automated QA checks
- `scripts/smoke.sh` — CI-safe end-to-end check (no browser, no network)
- `templates/remotion-starter/` — working Remotion project (renders a demo video)
- `examples/60s-explainer/` — complete worked example (brief + script + README)

## Guardrails

- **No real people/voices without consent.** Never clone a real person's voice or likeness. Use licensed stock or synthetic voices.
- **No copyrighted music.** Use royalty-free / CC0 tracks or generated audio only.
- **Fact-check claims.** If the script makes factual claims, verify them before rendering. Mark AI-generated visuals as such where required.
- **Keep renders reproducible.** Pin dependency versions, commit `script.json` + `props.json`, and re-render from code — never hand-edit the MP4.
- **Respect platform rules.** Disclose AI-generated content where the platform requires it (YouTube, TikTok, Meta).

## When NOT to use this skill

- The user wants to edit an existing video file (trim, merge, re-encode) — use FFmpeg directly.
- The user wants a fully hand-animated film — this pipeline produces motion-graphics/explainer style, not character animation.
- The user wants live-action footage shot on camera — this skill can still do the edit/caption/render stages, but not the shoot.
