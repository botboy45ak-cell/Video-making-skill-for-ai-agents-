#!/usr/bin/env python3
"""
music.py — procedural royalty-free music bed (no samples, no network, no license).

    python3 music.py --duration 57 --out public/music/bed.wav --mood tech

Moods: tech (minor 9th pad + arp), calm (major 7 pad), upbeat (major, faster arp),
dark (minor, slow, low drone).

It is intentionally subtle: the goal is to remove dead air under narration, not to
be the star. Mix it at -22 dBFS under voice (see references/audio.md).
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 48000

SCALES = {
    # (semitone offsets from A2=110Hz-ish root, arp pattern, bpm)
    "tech": ([0, 3, 7, 10, 14], [0, 2, 4, 2, 3, 2, 1, 2], 104),
    "calm": ([0, 4, 7, 11, 14], [0, 1, 2, 4, 2, 1], 74),
    "upbeat": ([0, 4, 7, 9, 12], [0, 2, 1, 3, 4, 3, 2, 1], 120),
    "dark": ([0, 3, 7, 8, 12], [0, 1, 3, 1], 66),
}


def note(root_hz: float, semis: int) -> float:
    return root_hz * (2 ** (semis / 12))


def adsr(n: int, a: float, d: float, s: float, r: float) -> np.ndarray:
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    s_n = max(0, n - a_n - d_n - r_n)
    env = np.concatenate([
        np.linspace(0, 1, max(1, a_n), endpoint=False),
        np.linspace(1, s, max(1, d_n), endpoint=False),
        np.full(s_n, s),
        np.linspace(s, 0, max(1, r_n)),
    ])
    return env[:n] if len(env) >= n else np.pad(env, (0, n - len(env)))


def pad_voice(freq: float, n: int, detune: float = 0.006) -> np.ndarray:
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for k, amp in ((1, 1.0), (2, 0.28), (3, 0.12), (5, 0.05)):
        for dt in (-detune, 0.0, detune):
            sig += amp * np.sin(2 * np.pi * freq * (1 + dt) * k * t) / 3
    return sig * adsr(n, 0.9, 0.6, 0.75, 1.2)


def pluck_voice(freq: float, n: int) -> np.ndarray:
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t)
    return sig * np.exp(-t * 6.5)


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    alpha = np.exp(-2 * np.pi * cutoff / SR)
    out = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - alpha) * v + alpha * acc
        out[i] = acc
    return out


def reverb(x: np.ndarray, wet: float = 0.25) -> np.ndarray:
    out = x.copy()
    for delay_ms, gain in ((83, 0.4), (127, 0.3), (211, 0.2), (337, 0.12)):
        d = int(delay_ms / 1000 * SR)
        if d < len(x):
            out[d:] += gain * wet * x[:-d]
    return out


def build(duration: float, mood: str, root_hz: float) -> np.ndarray:
    scale, arp, bpm = SCALES[mood]
    n = int(duration * SR)
    mix = np.zeros(n)

    beat = 60 / bpm
    bar = beat * 4
    chords = [(0, 2, 4), (3, 0, 1), (1, 3, 2), (2, 4, 0)]

    # pads, one chord per bar
    bar_i = 0
    start = 0.0
    while start < duration:
        length = int(min(bar * 1.15, duration - start) * SR)
        if length > SR // 4:
            idx = bar_i % len(chords)
            seg = np.zeros(length)
            for step in chords[idx]:
                seg += pad_voice(note(root_hz, scale[step % len(scale)]), length)
            mix[int(start * SR):int(start * SR) + length] += seg * 0.22
        start += bar
        bar_i += 1

    # arpeggio, one note per half beat
    t = 0.0
    k = 0
    while t < duration - 0.2:
        idx = arp[k % len(arp)]
        voice = pluck_voice(note(root_hz * 2, scale[idx % len(scale)]), int(0.9 * SR))
        at = int(t * SR)
        end = min(n, at + len(voice))
        mix[at:end] += voice[: end - at] * 0.13
        t += beat / 2
        k += 1

    # sub drone
    tt = np.arange(n) / SR
    mix += 0.06 * np.sin(2 * np.pi * root_hz / 2 * tt)

    mix = lowpass(mix, 3800)
    mix = reverb(mix, 0.3)

    # gentle fades so the bed never starts/ends abruptly
    fade_in, fade_out = int(0.8 * SR), int(2.0 * SR)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)

    peak = np.max(np.abs(mix)) or 1.0
    return mix / peak * 0.7


def main():
    ap = argparse.ArgumentParser(description="Generate a procedural music bed")
    ap.add_argument("--duration", type=float, required=True, help="seconds")
    ap.add_argument("--out", default="public/music/bed.wav")
    ap.add_argument("--mood", choices=list(SCALES), default="tech")
    ap.add_argument("--root", type=float, default=110.0, help="root frequency Hz (110 = A2)")
    args = ap.parse_args()

    mono = build(args.duration, args.mood, args.root)
    # subtle stereo width via a short haas delay
    delay = int(0.011 * SR)
    left = mono
    right = np.concatenate([np.zeros(delay), mono[: len(mono) - delay]])
    stereo = np.stack([left, right], axis=1)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo, -1, 1)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((pcm * 32767).astype("<i2").tobytes())
    print(f"[music] {args.duration:.1f}s '{args.mood}' bed -> {out}")


if __name__ == "__main__":
    main()
