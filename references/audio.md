# Audio: voiceover, music, mixing, loudness

## Voiceover

### Default (free): Edge TTS via `scripts/tts.py`

```bash
python3 scripts/tts.py --script script.json --out public/voiceover.wav --words words.json
```

Per-scene synthesis, then concatenated with small gaps. Word timings come from
`edge-tts`'s WordBoundary events, scaled to the concatenated timeline.

Good voice presets (en):

| Voice | Character | Use for |
|-------|-----------|---------|
| `en-US-AndrewNeural` | warm, confident male | explainers, dev content |
| `en-US-AvaNeural` | bright, friendly female | product, social |
| `en-US-EmmaNeural` | clear, neutral female | tutorials |
| `en-US-BrianNeural` | calm, deep male | documentary |
| `en-GB-SoniaNeural` | crisp British female | premium brand |
| `en-IN-NeerjaNeural` / `en-IN-PrabhatNeural` | Indian English | India-market content |

Other languages: any `xx-XX-*Neural` voice. Pass `--voice` and `--rate=+5%` / `--pitch=-2Hz` to taste.

### Paid upgrades

- **ElevenLabs** — best prosody, per-character billing. `providers.md`.
- **OpenAI TTS** (`tts-1-hd`) — cheap, good for drafts.
- **Google Cloud / Azure** — SSML control, word timings built in.

Never clone a real person's voice without written consent.

### Narration writing rules

- One idea per sentence. Max ~20 words.
- Write for the ear: contractions, short clauses, no parenthetical asides.
- Spell out numbers that are read ("forty-two percent", not "42%") when TTS mangles them; keep digits on screen.
- Put a comma before lists; em dashes become long pauses.
- Target **150 wpm ± 10%**. At 150 wpm, 1 word ≈ 0.4 s.

## Music

- Royalty-free only: Pixabay Music, Free Music Archive (CC0/CC-BY), Uppbeat (with attribution), YouTube Audio Library.
- Keep one bed per video. Loop with crossfade to cover duration.
- **Duck under narration**: sidechain-style — music at −22 dBFS when voice is present, −14 dBFS in gaps.
- Fade in 0.5 s, fade out 1.5 s.

FFmpeg ducking (simple, no sidechain):

```bash
ffmpeg -i voice.wav -i bed.mp3 -filter_complex \
 "[1:a]volume=0.12,afade=t=in:st=0:d=0.5,afade=t=out:st=58:d=1.5[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]" \
 -map "[a]" -ar 48000 mixed.wav
```

## Loudness targets (deliverable)

| Platform | Integrated | True peak |
|----------|-----------|-----------|
| YouTube | −14 LUFS | ≤ −1 dBTP |
| TikTok / Reels | −14 LUFS | ≤ −1 dBTP |
| Podcast / web | −16 LUFS | ≤ −1 dBTP |
| Broadcast (EBU R128) | −23 LUFS | ≤ −1 dBTP |

Normalize once, at the end:

```bash
ffmpeg -i in.mp4 -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:v copy out.mp4
```

## Silence + noise

- Trim leading/trailing silence on each scene clip (`silenceremove`).
- Add 40–80 ms of room tone between scenes so cuts don't pop.
- Never leave > 0.4 s of absolute digital silence inside a scene — it reads as a glitch.

## SFX palette

- Whoosh for transitions (subtle, −26 dBFS)
- Soft click/pop for UI reveals
- Low sub hit for section changes
- Keep SFX ≤ 10% of total duration or it feels noisy
