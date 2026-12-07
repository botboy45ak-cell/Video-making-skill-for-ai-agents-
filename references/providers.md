# Providers, keys, and fallbacks

The pipeline is **local-first**. Every paid provider is optional and has a free fallback, so a render never fails because a key is missing.

## Capability matrix

| Capability | Free / default | Paid upgrade | Fallback if unavailable |
|-----------|----------------|--------------|--------------------------|
| Voiceover | Edge TTS (`edge-tts`, free) | ElevenLabs, OpenAI TTS, Azure | silent track + estimated timings |
| Stock video/photo | Pexels / Pixabay (free key) | Storyblocks, Artgrid | procedural gradient/pattern |
| AI images | any image model available to the agent | Midjourney, Ideogram, Flux | procedural pattern |
| AI video clips | — | Runway, Pika, Veo, Kling | image + Ken Burns (zoom/pan) |
| Music | Pixabay Music, FMA | Epidemic Sound, Artlist | generated ambient pad |
| SFX | Freesound (CC0 filter) | Artlist SFX | none |
| Captions | `scripts/captions.py` | Whisper API (word-level) | estimated from script |
| Render | Remotion (free for individuals/small teams) | Remotion Cloud / Lambda | local FFmpeg concat |

> Licensing: Remotion requires a company license for teams > 3. Check before commercial use.

## Environment variables

```bash
# Optional — the pipeline works without any of these
ELEVENLABS_API_KEY=
OPENAI_API_KEY=
PEXELS_API_KEY=
PIXABAY_API_KEY=
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
```

Read keys from env only. Never write them into `script.json`, `props.json`, or logs.

## ElevenLabs (premium voice)

```bash
curl -s -X POST "https://api.elevenlabs.io/v1/text-to-speech/$VOICE_ID" \
  -H "xi-api-key: $ELEVENLABS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"text":"...","model_id":"eleven_multilingual_v2",
       "voice_settings":{"stability":0.45,"similarity_boost":0.75}}' \
  --output out/voice.mp3
```

Word timings: request `with-timestamps` endpoint, or re-align with Whisper.

## OpenAI TTS

```bash
curl -s https://api.openai.com/v1/audio/speech \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"tts-1-hd","voice":"alloy","input":"..."}' --output out/voice.mp3
```

## Pexels (stock)

```bash
curl -s "https://api.pexels.com/videos/search?query=server%20room&per_page=5" \
  -H "Authorization: $PEXELS_API_KEY"
```

Pick by `duration`, `width`, and license. Download the smallest variant that covers the frame (never upscale SD into 1080p).

## Whisper (real word timings for any audio)

```bash
pip install faster-whisper
python3 - <<'PY'
from faster_whisper import WhisperModel
m = WhisperModel("small", compute_type="int8")
segs, _ = m.transcribe("public/voiceover.wav", word_timestamps=True)
for s in segs:
    for w in s.words:
        print(w.start, w.end, w.word)
PY
```

Use this when: voiceover came from a provider without timings, or you replaced narration with user-recorded audio.

## Graceful degradation contract

`scripts/pipeline.py` prints a capability report:

```
[providers] tts=edge(free)  stock=none  images=none  render=remotion(local)
[providers] using procedural placeholders for 3 scenes
```

The agent must surface this to the user rather than silently shipping placeholder visuals.
