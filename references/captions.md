# Captions & text safety

## Two caption modes

1. **Sidecar** — `captions.srt` / `captions.vtt` uploaded alongside. Best for long-form YouTube, accessibility.
2. **Burned-in (karaoke)** — rendered into the video. Required for social (Shorts/Reels/TikTok) because ~80% of mobile views are muted.

Produce both. `scripts/captions.py` writes all three files (`srt`, `vtt`, `json`).

## Burned-in styling

| Property | 16:9 | 9:16 |
|----------|------|------|
| Font size | 48–56 px | 64–72 px |
| Weight | 700–800 | 800 |
| Max chars/line | 38 | 28 |
| Lines shown | 2 | 2 |
| Position | bottom 12% | center-lower third |
| Background | none or 60% black pill | 70% black pill, radius 12 |
| Highlight | active word in `accent`, others `#F8FAFC` | same |
| Stroke/shadow | 2 px shadow for contrast | 3 px shadow |

Rules:
- **Max 2 lines on screen.** Break at clause boundaries, never mid-word.
- Active word highlight, not a full-line wipe.
- Never put captions over a busy area — reserve a caption safe band.
- Uppercase only for emphasis, never whole captions (bad readability for long text).

## Safe zones

- **Action-safe:** keep all text ≥ 5% from every edge.
- **YouTube Shorts / TikTok UI:** reserve top 10% (title/search) and bottom 18% (captions/CTA buttons).
- **Instagram Reels:** bottom 20% covered by profile + caption; top 8% by camera icon.
- Center content, keep critical text in the middle 60% vertically on 9:16.

## SRT/VTT format

```
1
00:00:00,020 --> 00:00:02,180
You can ship a polished video
```

VTT adds `WEBVTT` header and uses `.` for milliseconds. Keep cue duration ≥ 0.8 s and ≤ 6 s. Split long cues at punctuation.

## Karaoke JSON (consumed by Remotion)

```json
[
  { "scene": "hook", "start": 0.02, "end": 0.19, "w": "You", "emphasis": false },
  { "scene": "hook", "start": 0.19, "end": 0.31, "w": "can", "emphasis": false }
]
```

The `KaraokeCaption` component finds words where `start <= t <= end` and offsets the caption window so the active word stays on the first line.

## Chunking algorithm

1. Walk words, group into cues.
2. Break when: punctuation (`.`, `?`, `!`, `,` + pause > 250 ms), or line length > 38 chars, or cue duration > 5 s.
3. Balance lines so the last line isn't a single orphan word — pull the previous word down.

## Accessibility

- Sidecar captions must be ≥ 99% accurate; fix proper nouns manually in `captions.srt`.
- Avoid all-caps and emoji-only cues (screen readers).
- If audio has music-only stretches, add `[music]` cues.
- Provide a transcript (`transcript.txt`) generated from `words.json` in the publish pack.
