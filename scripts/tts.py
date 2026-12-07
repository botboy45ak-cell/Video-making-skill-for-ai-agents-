#!/usr/bin/env python3
"""
tts.py — free neural voiceover with word-level timings (Edge TTS).

    python3 tts.py --script script.json --out public/audio/voiceover.wav \
                   --words words.json [--voice en-US-AndrewNeural] [--rate=+4%]

Behavior
--------
* Synthesizes each scene separately, inserting a short gap between scenes.
* Captures WordBoundary events -> word timings offset onto the joined timeline.
* Concatenates WAVs natively (stdlib `wave`) — no ffmpeg required.
* `--fallback silent` writes a silent WAV + estimated timings if edge-tts or
  the network is unavailable, so downstream stages always run.

Output `words.json` schema: see references/pipeline.md (Stage 3).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
import wave
from pathlib import Path

SAMPLE_RATE = 48000
GAP_MS = 320          # silence between scenes
LEAD_MS = 180
WPS = 2.6


def die(msg: str, code: int = 1):
    print(f"[error] {msg}", file=sys.stderr)
    sys.exit(code)


def warn(msg: str):
    print(f"[warn] {msg}", file=sys.stderr)


def load_json(path):
    p = Path(path)
    if not p.exists():
        die(f"file not found: {p}")
    return json.loads(p.read_text(encoding="utf-8"))


def write_json(path, data):
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[write] {p}")


# ------------------------------------------------------------------ audio
def _silence(n_bytes: int) -> bytes:
    return b"\x00" * n_bytes


def ms_to_bytes(ms: int, channels=1, sampwidth=2) -> int:
    return int(SAMPLE_RATE * ms / 1000) * channels * sampwidth


def join_wavs(parts: list[Path], gaps_ms: list[int], out: Path, lead_ms: int) -> float:
    """Concatenate mono 16-bit PCM wavs with silence between; return duration."""
    out.parent.mkdir(parents=True, exist_ok=True)
    total_frames = 0
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(_silence(ms_to_bytes(lead_ms)))
        total_frames += ms_to_bytes(lead_ms) // 2
        for i, part in enumerate(parts):
            with wave.open(str(part), "rb") as r:
                if (r.getnchannels(), r.getsampwidth(), r.getframerate()) != (1, 2, SAMPLE_RATE):
                    warn(f"{part.name}: {r.getnchannels()}ch/{r.getsampwidth()*8}bit/"
                         f"{r.getframerate()}Hz differs from target 1ch/16bit/{SAMPLE_RATE}Hz")
                data = r.readframes(r.getnframes())
                w.writeframes(data)
                total_frames += len(data) // 2
            if i < len(parts) - 1:
                w.writeframes(_silence(ms_to_bytes(gaps_ms[i])))
                total_frames += ms_to_bytes(gaps_ms[i]) // 2
    return total_frames / SAMPLE_RATE


def synth_silent(scenes: list[dict], out: Path, words_out: Path, voice: str):
    """Estimate timings at 150 wpm and write a silent track of matching length."""
    timeline, cursor = [], 0.0
    for s in scenes:
        text = s.get("narration", "").strip()
        toks = text.split()
        per = 1.0 / WPS
        words = []
        t = cursor
        for tok in toks:
            words.append({"w": tok, "s": round(t, 3), "e": round(t + per * 0.92, 3)})
            t += per
        dur = max(1.0, len(toks) * per)
        timeline.append(
            {"id": s["id"], "start": round(cursor, 3), "end": round(cursor + dur, 3),
             "audio": None, "words": words}
        )
        cursor += dur + GAP_MS / 1000
    total = cursor + 0.4
    frames = int(total * SAMPLE_RATE)
    out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(b"\x00" * frames * 2)
    write_json(words_out, {"voice": voice, "sample_rate": SAMPLE_RATE, "duration": round(total, 3),
                           "generated": "silent-fallback", "audio": None, "scenes": timeline})
    print(f"[tts] silent fallback: {total:.1f}s track -> {out}")


# ------------------------------------------------------------------ edge tts
async def synth_edge(scenes: list[dict], voice: str, rate: str, pitch: str,
                     tmp: Path, words_out: Path, out_wav: Path):
    import edge_tts  # noqa: WPS433 (optional dependency)

    tmp.mkdir(parents=True, exist_ok=True)
    parts, gaps, boundaries = [], [], []
    for i, s in enumerate(scenes):
        text = s.get("narration", "").strip()
        mp3 = tmp / f"{i:02d}-{s['id']}.mp3"
        words = []
        comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
        with open(mp3, "wb") as f:
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    words.append(
                        {"w": chunk["text"],
                         "s": round(chunk["offset"] / 1e7, 3),
                         "e": round((chunk["offset"] + chunk["duration"]) / 1e7, 3)}
                    )
        if not mp3.exists() or mp3.stat().st_size == 0:
            raise RuntimeError(f"edge-tts produced no audio for scene '{s['id']}'")
        parts.append(mp3)
        gaps.append(GAP_MS)
        boundaries.append(words)
        print(f"[tts] {s['id']:<14} {len(words):>3} words, {mp3.stat().st_size/1024:>6.1f} KB")

    # Convert mp3 -> wav (ffmpeg) OR decode via pydub/audioread if available.
    wavs = []
    for mp3 in parts:
        wav = mp3.with_suffix(".wav")
        _to_wav(mp3, wav)
        wavs.append(wav)

    duration = join_wavs(wavs, gaps, out_wav, LEAD_MS)

    timeline, cursor = [], LEAD_MS / 1000
    for s, words, wav in zip(scenes, boundaries, wavs):
        with wave.open(str(wav), "rb") as r:
            clip = r.getnframes() / r.getframerate()
        shifted = [{"w": w["w"], "s": round(w["s"] + cursor, 3), "e": round(w["e"] + cursor, 3)}
                   for w in words]
        timeline.append({"id": s["id"], "start": round(cursor, 3),
                         "end": round(cursor + clip, 3), "audio": None, "words": shifted})
        cursor += clip + GAP_MS / 1000

    write_json(words_out, {"voice": voice, "sample_rate": SAMPLE_RATE,
                           "duration": round(duration, 3), "generated": "edge-tts",
                           "audio": str(out_wav), "scenes": timeline})
    print(f"[tts] {duration:.1f}s voiceover -> {out_wav}")
    return timeline


def _ffmpeg() -> str | None:
    """System ffmpeg, else the static build shipped by imageio-ffmpeg."""
    import shutil
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def _to_wav(src: Path, dst: Path):
    import subprocess
    exe = _ffmpeg()
    if not exe:
        die("ffmpeg is required to decode edge-tts mp3 output. "
            "Install ffmpeg (or `pip install imageio-ffmpeg`), or run with --fallback silent.")
    subprocess.run(
        [exe, "-y", "-v", "error", "-i", str(src), "-ac", "1",
         "-ar", str(SAMPLE_RATE), "-acodec", "pcm_s16le", str(dst)],
        check=True,
    )


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser(description="Generate voiceover + word timings")
    ap.add_argument("--script", required=True)
    ap.add_argument("--out", default="public/audio/voiceover.wav")
    ap.add_argument("--words", default="words.json")
    ap.add_argument("--voice", default=None)
    ap.add_argument("--rate", default="+3%")
    ap.add_argument("--pitch", default="+0Hz")
    ap.add_argument("--fallback", choices=["silent", "fail"], default="silent")
    ap.add_argument("--tmp", default=".tts-tmp")
    args = ap.parse_args()

    script = load_json(args.script)
    scenes = script.get("scenes", [])
    if not scenes:
        die("script has no scenes")
    voice = args.voice or script.get("meta", {}).get("voice") or "en-US-AndrewNeural"

    try:
        asyncio.run(
            synth_edge(scenes, voice, args.rate, args.pitch,
                       Path(args.tmp), Path(args.words), Path(args.out))
        )
    except Exception as e:  # network, missing dep, ffmpeg, provider error
        msg = f"edge-tts failed: {type(e).__name__}: {e}"
        if args.fallback == "fail":
            die(msg)
        warn(msg)
        warn("falling back to silent track + estimated timings")
        synth_silent(scenes, Path(args.out), Path(args.words), voice)


if __name__ == "__main__":
    main()
