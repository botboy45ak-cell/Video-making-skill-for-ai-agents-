#!/usr/bin/env python3
"""
pipeline.py — orchestrator for the code-first video pipeline.

Subcommands
-----------
  check    --script script.json              validate brief/script contract
  plan     --script script.json              print scene/duration table
  scaffold --brief brief.json --out DIR      create a project from the template
  build    --script script.json --words words.json --out props.json
                                             merge script + timings into Remotion props
  all      --brief brief.json --out DIR      scaffold + tts + captions + build (best effort)

Design: every stage is optional. Missing inputs produce estimates + warnings,
never a crash, so an agent can always reach a renderable state.
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

WPS = 2.6           # words per second of narration (150 wpm)
MIN_SCENE = 2.5     # seconds
MAX_SCENE = 12.0
HEAD_PAD = 6        # frames of breathing room before narration in each scene
TAIL_PAD = 6
TAIL_FRAMES = 24    # outro hold
GAP_SECS = 0.32     # silence between scenes when estimating

SIZES = {
    "16:9": (1920, 1080),
    "9:16": (1080, 1920),
    "1:1": (1080, 1080),
    "4:5": (1080, 1350),
}


# ---------------------------------------------------------------- utilities
def die(msg: str, code: int = 1):
    print(f"[error] {msg}", file=sys.stderr)
    sys.exit(code)


def warn(msg: str):
    print(f"[warn] {msg}", file=sys.stderr)


def load_json(path: str | Path) -> dict:
    p = Path(path)
    if not p.exists():
        die(f"file not found: {p}")
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        die(f"invalid JSON in {p}: {e}")


def write_json(path: str | Path, data) -> None:
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[write] {p}")


def words_of(text: str) -> list[str]:
    return [w for w in text.replace("\n", " ").split(" ") if w.strip()]


def estimate_seconds(text: str) -> float:
    return max(MIN_SCENE, round(len(words_of(text)) / WPS, 2))


# ---------------------------------------------------------------- check
def cmd_check(args):
    script = load_json(args.script)
    problems: list[str] = []

    meta = script.get("meta", {})
    scenes = script.get("scenes", [])
    if not scenes:
        die("script has no scenes")

    for key in ("title", "fps"):
        if key not in meta:
            problems.append(f"meta.{key} missing")

    ids = [s.get("id") for s in scenes]
    if len(ids) != len(set(ids)):
        problems.append("duplicate scene ids")

    total_words = 0
    total_secs = 0.0
    for i, s in enumerate(scenes):
        tag = s.get("id") or f"scene[{i}]"
        for key in ("id", "narration", "on_screen", "visual"):
            if not s.get(key):
                problems.append(f"{tag}: missing '{key}'")
        n = len(words_of(s.get("narration", "")))
        total_words += n
        secs = s.get("duration") or estimate_seconds(s.get("narration", ""))
        total_secs += secs
        if secs < MIN_SCENE:
            problems.append(f"{tag}: {secs:.1f}s < {MIN_SCENE}s minimum")
        if secs > MAX_SCENE:
            problems.append(f"{tag}: {secs:.1f}s > {MAX_SCENE}s maximum")
        if len(words_of(s.get("on_screen", ""))) > 8:
            problems.append(f"{tag}: on_screen > 8 words")

    print(f"[script] {len(scenes)} scenes, {total_words} words, ~{total_secs:.1f}s")
    for p in problems:
        print(f"  - {p}")
    if not problems:
        print("[check] PASS — script satisfies the contract")
        return 0
    print(f"[check] {len(problems)} issue(s) — fix before rendering")
    return 2


# ---------------------------------------------------------------- plan
def cmd_plan(args):
    script = load_json(args.script)
    meta = script.get("meta", {})
    fps = int(meta.get("fps", 30))
    print(f"{'scene':<14}{'words':>6}{'secs':>7}{'frames':>8}  visual")
    print("-" * 56)
    total_frames = 0
    for s in script["scenes"]:
        words = len(words_of(s.get("narration", "")))
        secs = s.get("duration") or estimate_seconds(s.get("narration", ""))
        frames = int(round(secs * fps)) + HEAD_PAD + TAIL_PAD
        total_frames += frames
        print(f"{s['id']:<14}{words:>6}{secs:>7.1f}{frames:>8}  {s.get('visual','-')}")
    total_frames += TAIL_FRAMES
    print("-" * 56)
    print(f"{'TOTAL':<14}{'':>6}{total_frames/fps:>7.1f}{total_frames:>8}  ({total_frames/fps/60:.2f} min)")
    return 0


# ---------------------------------------------------------------- scaffold
def cmd_scaffold(args):
    brief = load_json(args.brief)
    here = Path(__file__).resolve().parent
    template = here.parent / "templates" / "remotion-starter"
    if not template.exists():
        die(f"template not found at {template}")
    out = Path(args.out)
    if out.exists() and any(out.iterdir()) and not args.force:
        die(f"{out} is not empty (use --force to overwrite)")
    if out.exists() and args.force:
        shutil.rmtree(out)
    shutil.copytree(template, out)
    write_json(out / "brief.json", brief)

    aspect = brief.get("aspect", "16:9")
    w, h = SIZES.get(aspect, SIZES["16:9"])
    meta = {
        "title": brief.get("title", "Untitled"),
        "thumbnailText": brief.get("thumbnailText") or brief.get("title", "Untitled"),
        "language": brief.get("language", "en"),
        "voice": brief.get("voice", "en-US-AndrewNeural"),
        "width": w,
        "height": h,
        "fps": 30,
        "brand": brief.get("brand"),
    }
    if not meta["brand"]:
        meta.pop("brand")
    existing = out / "script.json"
    if getattr(args, "script", None):
        src = Path(args.script)
        if not src.exists():
            die(f"--script not found: {src}")
        shutil.copy(src, existing)
        print(f"[scaffold] script.json <- {src}")
    elif existing.exists() and not args.force:
        print("[scaffold] kept existing script.json")
    else:
        write_json(existing, {"meta": meta, "scenes": _starter_scenes(brief)})
    print(f"[scaffold] project at {out}")
    print(f"           next: cd {out} && npm install && python3 ../scripts/tts.py --script script.json --out public/audio/voiceover.wav --words words.json")
    return 0


def _starter_scenes(brief: dict) -> list[dict]:
    title = brief.get("title", "Untitled video")
    goal = brief.get("goal", "")
    cta = brief.get("cta", "Thanks for watching.")
    return [
        {
            "id": "hook",
            "narration": f"Here is the short version: {title}.",
            "on_screen": title[:42],
            "visual": "kinetic-title",
            "asset": None,
            "transition": "fade",
        },
        {
            "id": "point",
            "narration": goal or "One clear idea, one clean cut, every time.",
            "on_screen": "The one idea",
            "visual": "stage-list",
            "asset": None,
            "transition": "slide",
        },
        {
            "id": "outro",
            "narration": cta,
            "on_screen": cta[:42],
            "visual": "logo-outro",
            "asset": None,
            "transition": "fade",
        },
    ]


# ---------------------------------------------------------------- build
def _static_path(path: str | None) -> str | None:
    """public/audio/x.wav -> audio/x.wav (Remotion staticFile is rooted at public/)."""
    if not path:
        return None
    s = str(path).replace("\\", "/")
    for prefix in ("public/", "./public/"):
        if s.startswith(prefix):
            return s[len(prefix):]
    return s


def cmd_build(args):
    script = load_json(args.script)
    meta = script.get("meta", {})
    fps = int(meta.get("fps", 30))
    words_doc = load_json(args.words) if args.words and Path(args.words).exists() else None
    if words_doc is None:
        warn("no words.json — using estimated timings (render will be silent)")

    timing = {s["id"]: s for s in (words_doc or {}).get("scenes", [])}
    scenes = script["scenes"]

    # Timings are ABSOLUTE on the joined voiceover track, so scene starts and
    # caption timestamps line up with the audio without extra bookkeeping.
    starts: list[float] = []
    if timing and all(s["id"] in timing for s in scenes):
        starts = [float(timing[s["id"]]["start"]) for s in scenes]
        ends = [float(timing[s["id"]]["end"]) for s in scenes]
        total_secs = float((words_doc or {}).get("duration") or (ends[-1] + 0.4))
    else:
        cursor = 0.0
        for s in scenes:
            starts.append(cursor)
            cursor += (s.get("duration") or estimate_seconds(s.get("narration", ""))) + GAP_SECS
        ends = [starts[i] + (s.get("duration") or estimate_seconds(s.get("narration", "")))
                for i, s in enumerate(scenes)]
        total_secs = cursor + 0.4

    scenes_out = []
    for i, s in enumerate(scenes):
        frm = int(round(starts[i] * fps))
        if i + 1 < len(scenes):
            nxt = int(round(starts[i + 1] * fps))
            frames = max(1, nxt - frm)
        else:
            frames = max(1, int(round((total_secs - starts[i]) * fps)) + TAIL_FRAMES)
        scenes_out.append(
            {
                "id": s["id"],
                "from": frm,
                "durationInFrames": frames,
                "narration": s.get("narration", ""),
                "onScreen": s.get("on_screen", ""),
                "visual": s.get("visual", "kinetic-title"),
                "asset": s.get("asset"),
                "emphasis": s.get("emphasis", []),
                "transition": s.get("transition", "fade"),
                "items": s.get("items"),
            }
        )

    total = max(sc["from"] + sc["durationInFrames"] for sc in scenes_out)

    caption_words = None
    cap_path = args.captions_file
    if cap_path and Path(cap_path).exists():
        caption_words = load_json(cap_path)
    elif args.captions:
        guess = Path(args.words).parent / "public/captions/captions.json"
        if guess.exists():
            caption_words = load_json(guess)
        else:
            warn("--captions requested but no captions.json found; captions disabled")

    props = {
        "meta": {
            "title": meta.get("title", "Untitled"),
            "thumbnailText": meta.get("thumbnailText"),
            "width": int(meta.get("width", 1920)),
            "height": int(meta.get("height", 1080)),
            "fps": fps,
            "durationInFrames": total,
            "brand": meta.get("brand")
            or {"primary": "#6366F1", "accent": "#22D3EE", "bg": "#0B1020", "text": "#F8FAFC"},
        },
        "audio": {
            "voiceover": _static_path((words_doc or {}).get("audio")),
            "music": _static_path(meta.get("music")),
            "musicVolume": float(meta.get("musicVolume", 0.12)),
        },
        "captions": "captions/captions.json" if caption_words else None,
        "captionWords": caption_words,
        "scenes": scenes_out,
    }
    write_json(args.out, props)
    print(f"[build] {len(scenes_out)} scenes, {total} frames ({total/fps:.1f}s @ {fps}fps)")
    print(f"[build] audio: {props['audio']['voiceover'] or 'none'} | captions: "
          f"{len(caption_words) if caption_words else 0} words")
    return 0


# ---------------------------------------------------------------- all
def cmd_all(args):
    here = Path(__file__).resolve().parent
    out = Path(args.out)
    ns = argparse.Namespace(**vars(args))
    ns.force = getattr(args, "force", False)
    cmd_scaffold(ns)

    py = sys.executable
    tts = subprocess.run(
        [py, str(here / "tts.py"), "--script", str(out / "script.json"),
         "--out", str(out / "public/audio/voiceover.wav"),
         "--words", str(out / "words.json")],
        capture_output=True, text=True,
    )
    print(tts.stdout.strip() or tts.stderr.strip())
    if tts.returncode != 0:
        warn("TTS unavailable — continuing with estimated timings (silent preview)")

    if (out / "words.json").exists():
        cap = subprocess.run(
            [py, str(here / "captions.py"), "--words", str(out / "words.json"),
             "--out", str(out / "public/captions")],
            capture_output=True, text=True,
        )
        print(cap.stdout.strip() or cap.stderr.strip())

    build = subprocess.run(
        [py, str(here / "pipeline.py"), "build",
         "--script", str(out / "script.json"),
         "--words", str(out / "words.json"),
         "--captions",
         "--captions-file", str(out / "public/captions/captions.json"),
         "--out", str(out / "props.json")],
        capture_output=True, text=True,
    )
    print(build.stdout.strip() or build.stderr.strip())
    print(f"[all] done. cd {out} && npm install && npx remotion studio")
    return 0


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description="Code-first video pipeline orchestrator")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("check", help="validate script.json")
    c.add_argument("--script", required=True)
    c.set_defaults(func=cmd_check)

    p = sub.add_parser("plan", help="print scene/duration table")
    p.add_argument("--script", required=True)
    p.set_defaults(func=cmd_plan)

    s = sub.add_parser("scaffold", help="create project from template")
    s.add_argument("--brief", required=True)
    s.add_argument("--out", required=True)
    s.add_argument("--force", action="store_true")
    s.add_argument("--script", help="use an existing script.json instead of a starter")
    s.set_defaults(func=cmd_scaffold)

    b = sub.add_parser("build", help="script + words -> props.json")
    b.add_argument("--script", required=True)
    b.add_argument("--words")
    b.add_argument("--captions", action="store_true", help="inline captions.json into props")
    b.add_argument("--captions-file", help="explicit path to captions.json")
    b.add_argument("--out", default="props.json")
    b.set_defaults(func=cmd_build)

    a = sub.add_parser("all", help="scaffold + tts + captions + build")
    a.add_argument("--brief", required=True)
    a.add_argument("--out", required=True)
    a.add_argument("--force", action="store_true")
    a.add_argument("--script", help="use an existing script.json instead of a starter")
    a.set_defaults(func=cmd_all)

    args = ap.parse_args()
    sys.exit(args.func(args))


if __name__ == "__main__":
    main()
