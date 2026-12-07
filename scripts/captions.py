#!/usr/bin/env python3
"""
captions.py — words.json -> SRT + VTT + karaoke JSON + transcript.

    python3 captions.py --words words.json --out public/captions [--max-chars 38] [--max-secs 5]

Chunking: greedy fill until a break trigger (sentence punctuation, clause
punctuation + pause, max chars, max duration). Orphan words are pulled back
onto the previous line so no cue ends with a single short word.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

SENTENCE_END = re.compile(r"[.!?…]$")
CLAUSE_END = re.compile(r"[,;:—–]$")


def load_json(path):
    p = Path(path)
    if not p.exists():
        raise SystemExit(f"[error] file not found: {p}")
    return json.loads(p.read_text(encoding="utf-8"))


def flat_words(doc: dict) -> list[dict]:
    out = []
    for scene in doc.get("scenes", []):
        emph = {e.lower().strip(".,!?") for e in scene.get("emphasis", [])}
        for w in scene.get("words", []):
            out.append(
                {
                    "w": w["w"],
                    "s": float(w["s"]),
                    "e": float(w["e"]),
                    "scene": scene["id"],
                    "emphasis": w["w"].lower().strip(".,!?") in emph,
                }
            )
    return out


def build_cues(words: list[dict], max_chars: int, max_secs: float) -> list[dict]:
    cues, cur = [], []

    def flush():
        nonlocal cur
        if cur:
            cues.append(
                {"start": cur[0]["s"], "end": max(cur[-1]["e"], cur[0]["s"] + 0.8),
                 "words": cur}
            )
            cur = []

    for i, w in enumerate(words):
        cur.append(w)
        text = " ".join(x["w"] for x in cur)
        dur = cur[-1]["e"] - cur[0]["s"]
        nxt = words[i + 1] if i + 1 < len(words) else None
        pause = (nxt["s"] - w["e"]) if nxt else 0.0

        break_here = (
            len(text) >= max_chars
            or dur >= max_secs
            or (SENTENCE_END.search(w["w"]) and (pause > 0.08 or not nxt))
            or (CLAUSE_END.search(w["w"]) and (pause > 0.22 or len(text) >= max_chars * 0.7))
            or (nxt is not None and nxt["scene"] != w["scene"])
        )
        if break_here:
            flush()

    flush()

    # de-orphan: if a cue's last line would be one short word, move it back
    for i in range(1, len(cues)):
        prev, cw = cues[i - 1], cues[i]["words"]
        if len(cw) == 1 and len(cw[0]["w"]) <= 4 and len(prev["words"]) <= 3:
            prev["words"].extend(cw)
            prev["end"] = max(prev["end"], cw[-1]["e"])
            cues[i]["words"] = []
    return [c for c in cues if c["words"]]


def fmt_ts(t: float, vtt: bool = False) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    sep = "." if vtt else ","
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"


def to_srt(cues: list[dict]) -> str:
    out = []
    for i, c in enumerate(cues, 1):
        out.append(f"{i}\n{fmt_ts(c['start'])} --> {fmt_ts(c['end'])}\n"
                   f"{' '.join(w['w'] for w in c['words'])}\n")
    return "\n".join(out)


def to_vtt(cues: list[dict]) -> str:
    out = ["WEBVTT\n"]
    for i, c in enumerate(cues, 1):
        out.append(f"{i}\n{fmt_ts(c['start'], True)} --> {fmt_ts(c['end'], True)}\n"
                   f"{' '.join(w['w'] for w in c['words'])}\n")
    return "\n".join(out)


def to_transcript(words: list[dict]) -> str:
    lines, scene, buf = [], None, []
    for w in words:
        if w["scene"] != scene:
            if buf:
                lines.append(" ".join(buf).strip())
            scene, buf = w["scene"], []
        buf.append(w["w"])
    if buf:
        lines.append(" ".join(buf).strip())
    return "\n\n".join(l[0].upper() + l[1:] if l else l for l in lines) + "\n"


def coverage(words: list[dict], cues: list[dict]) -> float:
    if not words:
        return 0.0
    covered = sum(len(c["words"]) for c in cues)
    return covered / len(words) * 100


def main():
    ap = argparse.ArgumentParser(description="Build SRT/VTT/karaoke captions from word timings")
    ap.add_argument("--words", required=True)
    ap.add_argument("--out", default="public/captions", help="output directory")
    ap.add_argument("--max-chars", type=int, default=38)
    ap.add_argument("--max-secs", type=float, default=5.0)
    args = ap.parse_args()

    doc = load_json(args.words)
    words = flat_words(doc)
    if not words:
        raise SystemExit("[error] words.json contains no words")

    cues = build_cues(words, args.max_chars, args.max_secs)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "captions.srt").write_text(to_srt(cues), encoding="utf-8")
    (out / "captions.vtt").write_text(to_vtt(cues), encoding="utf-8")
    (out / "transcript.txt").write_text(to_transcript(words), encoding="utf-8")
    (out / "captions.json").write_text(json.dumps(words, indent=2, ensure_ascii=False) + "\n",
                                       encoding="utf-8")

    print(f"[captions] {len(words)} words -> {len(cues)} cues "
          f"({coverage(words, cues):.1f}% coverage)")
    print(f"[captions] wrote {out}/captions.{{srt,vtt,json}}, {out}/transcript.txt")
    if coverage(words, cues) < 95:
        raise SystemExit("[error] caption coverage < 95% — check input timings")


if __name__ == "__main__":
    main()
