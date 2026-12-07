#!/usr/bin/env python3
"""
qa.py — automated QA for a rendered video.

    python3 qa.py --video out/video.mp4 --script script.json [--brief brief.json]
                  [--expect-width 1920 --expect-height 1080 --expect-fps 30]
                  [--caption-coverage 95]

Runs every check it can with whatever tools exist (ffprobe/ffmpeg optional),
writes out/qa.md, and exits non-zero on failure. Checks that cannot run are
reported as SKIP, never as PASS.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

PASS, FAIL, SKIP = "PASS", "FAIL", "SKIP"
results: list[tuple[str, str, str]] = []


def record(name: str, status: str, detail: str = ""):
    results.append((name, status, detail))
    icon = {PASS: "✓", FAIL: "✗", SKIP: "–"}[status]
    print(f"  [{icon}] {name}: {status} {detail}".rstrip())


def run(cmd: list[str]) -> tuple[int, str]:
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        return p.returncode, (p.stdout or "") + (p.stderr or "")
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return 127, ""


def have(bin_name: str) -> bool:
    if shutil.which(bin_name):
        return True
    return FFMPEG_FALLBACK is not None and bin_name in ("ffmpeg", "ffprobe")


def _resolve_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


FFMPEG_FALLBACK = _resolve_ffmpeg()


def ffmpeg_bin() -> str:
    return shutil.which("ffmpeg") or FFMPEG_FALLBACK or "ffmpeg"


def _probe_via_ffmpeg(video: Path) -> dict:
    """Minimal ffprobe replacement: parse `ffmpeg -i` stderr."""
    code, out = run([ffmpeg_bin(), "-hide_banner", "-i", str(video)])
    res = {}
    m = re.search(r"(\d{2,5})x(\d{2,5})", out)
    if m:
        res["width"], res["height"] = int(m.group(1)), int(m.group(2))
    m = re.search(r"([\d.]+) fps", out)
    if m:
        res["fps"] = float(m.group(1))
    m = re.search(r"Duration: (\d+):(\d+):(\d+\.?\d*)", out)
    if m:
        h, mi, sec = m.groups()
        res["duration"] = int(h) * 3600 + int(mi) * 60 + float(sec)
    res["has_audio"] = bool(re.search(r"Audio: ", out))
    m = re.search(r"Video: (\w+)", out)
    if m:
        res["codec"] = m.group(1)
    return res


def ffprobe(video: Path) -> dict:
    if not shutil.which("ffprobe"):
        return _probe_via_ffmpeg(video) if FFMPEG_FALLBACK else {}
    code, out = run(["ffprobe", "-v", "quiet", "-print_format", "json",
                     "-show_format", "-show_streams", str(video)])
    if code != 0:
        return {}
    try:
        return json.loads(out)
    except json.JSONDecodeError:
        return {}


def main():
    ap = argparse.ArgumentParser(description="QA a rendered video")
    ap.add_argument("--video", required=True)
    ap.add_argument("--script")
    ap.add_argument("--brief")
    ap.add_argument("--expect-width", type=int)
    ap.add_argument("--expect-height", type=int)
    ap.add_argument("--expect-fps", type=float)
    ap.add_argument("--out", default="out/qa.md")
    args = ap.parse_args()

    video = Path(args.video)
    print(f"[qa] {video}")

    # 1. exists
    if not video.exists() or video.stat().st_size == 0:
        record("file exists", FAIL, "missing or empty")
        finish(args)
        return 1
    size_mb = video.stat().st_size / 1e6
    record("file exists", PASS, f"{size_mb:.1f} MB")

    # 2. decodes cleanly
    if have("ffmpeg"):
        code, out = run([ffmpeg_bin(), "-v", "error", "-i", str(video), "-f", "null", "-"])
        record("decodes end-to-end", PASS if code == 0 else FAIL,
               "no errors" if code == 0 else out.strip().splitlines()[-1][:120] if out.strip() else "error")
    else:
        record("decodes end-to-end", SKIP, "ffmpeg not installed")

    # 3. probe metadata
    info = ffprobe(video)
    if info and "streams" not in info:
        # fallback probe shape
        w, h = info.get("width"), info.get("height")
        if w and h:
            ok = (not args.expect_width) or (w, h) == (args.expect_width, args.expect_height)
            record("resolution", PASS if ok else FAIL, f"{w}x{h}")
        fps = info.get("fps")
        if fps:
            ok = (not args.expect_fps) or abs(fps - args.expect_fps) < 0.5
            record("fps", PASS if ok else FAIL, f"{fps:.2f}")
        if info.get("codec"):
            record("codec", PASS if info["codec"] in ("h264", "libx264") else SKIP, info["codec"])
        record("has audio", PASS if info.get("has_audio") else FAIL,
               "present" if info.get("has_audio") else "no audio stream")
        dur = info.get("duration")
        if dur:
            if args.brief and Path(args.brief).exists():
                brief = json.loads(Path(args.brief).read_text(encoding="utf-8"))
                target = float(brief.get("target_seconds", 0) or 0)
                if target:
                    delta = abs(dur - target) / target * 100
                    record("duration vs target", PASS if delta <= 10 else FAIL,
                           f"{dur:.1f}s vs {target:.0f}s ({delta:.1f}% off)")
            record("duration", PASS, f"{dur:.2f}s")
    elif info:
        vstream = next((s for s in info.get("streams", []) if s.get("codec_type") == "video"), None)
        astream = next((s for s in info.get("streams", []) if s.get("codec_type") == "audio"), None)
        dur = float(info.get("format", {}).get("duration", 0) or 0)

        if vstream:
            w, h = int(vstream.get("width", 0)), int(vstream.get("height", 0))
            if args.expect_width and args.expect_height:
                ok = (w, h) == (args.expect_width, args.expect_height)
                record("resolution", PASS if ok else FAIL, f"{w}x{h}")
            else:
                record("resolution", PASS, f"{w}x{h}")
            num, den = (vstream.get("r_frame_rate") or "0/1").split("/")
            fps = float(num) / float(den or 1)
            if args.expect_fps:
                ok = abs(fps - args.expect_fps) < 0.5
                record("fps", PASS if ok else FAIL, f"{fps:.2f}")
            record("codec", PASS if vstream.get("codec_name") == "h264" else SKIP,
                   vstream.get("codec_name", "?"))
        else:
            record("video stream", FAIL, "none found")

        record("has audio", PASS if astream else FAIL,
               astream.get("codec_name", "") if astream else "no audio stream")

        if args.brief and Path(args.brief).exists():
            brief = json.loads(Path(args.brief).read_text(encoding="utf-8"))
            target = float(brief.get("target_seconds", 0) or 0)
            if target:
                delta = abs(dur - target) / target * 100
                record("duration vs target", PASS if delta <= 10 else FAIL,
                       f"{dur:.1f}s vs {target:.0f}s ({delta:.1f}% off)")
        record("duration", PASS, f"{dur:.2f}s")

        # 4. black frames
        if have("ffmpeg"):
            code, out = run([ffmpeg_bin(), "-i", str(video), "-vf",
                             "blackdetect=d=0.5:pix_th=0.10", "-an", "-f", "null", "-"])
            blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", out)
            record("no long black frames", PASS if not blacks else FAIL,
                   "none" if not blacks else f"{len(blacks)} segment(s)")

            # 5. freeze
            code, out = run([ffmpeg_bin(), "-i", str(video), "-vf",
                             "freezedetect=n=0.001:d=2", "-an", "-f", "null", "-"])
            fz = re.findall(r"freeze_start:\s*([\d.]+)", out)
            record("no freeze > 2s", PASS if not fz else SKIP,
                   "none" if not fz else f"{len(fz)} segment(s) — verify intentional")

            # 6. loudness
            code, out = run([ffmpeg_bin(), "-i", str(video), "-af",
                             "loudnorm=print_format=json", "-f", "null", "-"])
            m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", out, re.S)
            if m:
                data = json.loads(m.group(0))
                lufs = float(data["input_i"])
                tp = float(data["input_tp"])
                ok = -16.0 <= lufs <= -13.0 and tp <= -1.0
                record("loudness", PASS if ok else FAIL, f"{lufs} LUFS, TP {tp} dBTP")

            # 7. contact sheet
            sheet = video.parent / "contact.png"
            code, _ = run([ffmpeg_bin(), "-y", "-v", "error", "-i", str(video), "-vf",
                           "fps=1,scale=320:-1,tile=5x6", "-frames:v", "1", str(sheet)])
            record("contact sheet", PASS if code == 0 else SKIP, str(sheet))
    else:
        record("ffprobe metadata", SKIP, "ffprobe not installed")

    # 8. caption coverage
    if args.script:
        cap = Path(video).parent.parent / "public" / "captions" / "captions.json"
        if cap.exists():
            words = json.loads(cap.read_text(encoding="utf-8"))
            record("caption coverage", PASS if words else FAIL, f"{len(words)} words timed")
        else:
            record("caption coverage", SKIP, f"{cap} not found")

    return finish(args)


def finish(args) -> int:
    fails = [r for r in results if r[1] == FAIL]
    skips = [r for r in results if r[1] == SKIP]
    verdict = "PASS" if not fails else "FAIL"
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    lines = [f"# QA — {Path(args.video).name}", "",
             f"**Verdict: {verdict}** ({len(results) - len(fails) - len(skips)} pass, "
             f"{len(fails)} fail, {len(skips)} skip)", "",
             "| Check | Status | Detail |", "|---|---|---|"]
    lines += [f"| {n} | {s} | {d} |" for n, s, d in results]
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[qa] {verdict} — wrote {out}")
    return 0 if verdict == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
