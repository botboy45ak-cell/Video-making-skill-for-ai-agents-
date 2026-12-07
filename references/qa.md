# QA: definition of done

A video is **done** only when every item below passes. Run `python3 scripts/qa.py --video out/video.mp4 --script script.json`.

## Automated checks

| Check | Pass condition | How |
|-------|----------------|-----|
| Exists & plays | decodes end-to-end without error | `ffmpeg -v error -i out.mp4 -f null -` |
| Resolution / fps | match brief + platform | `ffprobe` |
| Duration | within ±10% of `target_seconds` | `ffprobe` |
| Audio present | mean volume > −40 dB, not silent | `ffmpeg volumedetect` |
| Loudness | integrated −16…−13 LUFS, TP ≤ −1 dBTP | `ffmpeg loudnorm print_format=json` |
| No long black | no black segment > 0.5 s | `ffmpeg blackdetect` |
| No freeze | no static stretch > 2 s (unless quote/outro) | `freezedetect` |
| Caption coverage | ≥ 95% of narration words have cues | compare `words.json` vs `captions.json` |
| Text safety | text bbox inside 5% safe margin | visual review + component constraints |
| First 3 s hook | visible text or motion within 15 frames | manual/frame extract |
| End card | CTA/logo held ≥ 2 s | manual/frame extract |

## Frame sampling (always do this)

```bash
# one frame per second into a contact sheet
ffmpeg -i out/video.mp4 -vf "fps=1,scale=320:-1,tile=5x6" -frames:v 1 out/contact.png
```

Open the contact sheet. Look for: overlapping text, off-frame elements, unreadable captions, jarring color jumps, empty frames. This catches ~80% of defects in one image.

## Visual review checklist (agent must state each as pass/fail)

- [ ] Hook lands in < 3 s and states the promise
- [ ] One idea per scene; no scene tries to say two things
- [ ] Text never overlaps a face, chart, or caption band
- [ ] Every caption fully readable for ≥ 0.8 s
- [ ] Transitions consistent (one family, not mixed randomly)
- [ ] Color contrast ≥ 4.5:1 for all text
- [ ] Motion has a reason (no decorative floating loops)
- [ ] Audio: narration clear, music ducked, no clipping
- [ ] End card: CTA visible, held ≥ 2 s
- [ ] No placeholder-looking gradients unless intentional

## Common defects → fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| Captions desync | scenes concatenated without accounting for gaps | rebuild timings from `words.json`, not estimates |
| Audio pops at cuts | abrupt clip boundaries | 40 ms fade in/out per scene clip |
| Text clipped on mobile | type sized for 16:9 | re-run type scale for 9:16 (+15%) |
| Feels slow | scenes > 8 s with static content | split scene, add motion or cut |
| Feels frantic | > 1 cut per 2 s | merge scenes, hold shots |
| Muddy voice | music not ducked | music −22 dBFS under voice |
| Quiet export | no loudness normalization | `loudnorm I=-14` |
| Black first frame | asset not loaded | preload + `delayRender`, hold 1 frame |

## Regression rule

Before a full re-render, render a 5-second slice around the changed scene:

```bash
npx remotion render src/index.ts MainVideo out/slice.mp4 --frames=120-270 --props=props.json
```

Only run the full render once the slice looks right.

## Sign-off

Write `out/qa.md` with: checks table (pass/fail), contact sheet path, loudness numbers, duration, and a one-line verdict. Only then present the video to the user.
