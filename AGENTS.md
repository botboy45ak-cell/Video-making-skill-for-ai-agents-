# Agent entrypoint

If you are an AI coding agent working in this repo (or using this repo as a skill),
read **[`SKILL.md`](./SKILL.md)** first. It is the operating manual: the 8-stage
pipeline, the formats table, guardrails, and the file map.

Then load only the reference you need:

| Task | Reference |
|------|-----------|
| Writing `brief.json` / `script.json` | `references/pipeline.md` |
| Building or fixing a visual component | `references/remotion-patterns.md` |
| Voice, music, mixing, loudness | `references/audio.md` |
| Captions, safe zones, SRT/VTT | `references/captions.md` |
| API keys, paid providers, fallbacks | `references/providers.md` |
| Deciding whether the video is done | `references/qa.md` |

## Non-negotiables

1. Never hand-edit the MP4. Edit `script.json` or a component, then re-render.
2. Run `python3 scripts/smoke.sh` after changing pipeline scripts.
3. Run `python3 scripts/qa.py` before telling the user a video is finished, and
   report any FAIL to them plainly — do not paper over a silent or malformed render.
4. Never put API keys in `script.json`, `props.json`, or logs.
5. Never clone a real person's voice or likeness; never ship copyrighted music.

## Fast commands

```bash
python3 scripts/pipeline.py all --brief B --script S --out PROJECT
python3 scripts/tts.py --script PROJECT/script.json --out PROJECT/public/audio/voiceover.wav --words PROJECT/words.json
python3 scripts/music.py --duration 58 --out PROJECT/public/music/bed.wav
python3 scripts/captions.py --words PROJECT/words.json --out PROJECT/public/captions
python3 scripts/pipeline.py build --script PROJECT/script.json --words PROJECT/words.json --captions --out PROJECT/props.json
cd PROJECT && npm install && npx remotion render src/index.ts MainVideo out/video.mp4 --props=props.json
python3 ../scripts/qa.py --video out/video.mp4 --script script.json --brief brief.json
```
