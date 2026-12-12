#!/usr/bin/env python3
"""Aesthetic review aid for a rendered reel: sampled contact sheet, flat-empty-area metric, reference comparison.

It measures what can be measured (how much of each frame is featureless flat colour, and for how long);
it does not judge beauty. The executing AI must still look at the sheets next to the style reference.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

try:
    from PIL import Image, ImageDraw, ImageStat
except ImportError:  # pragma: no cover - reported to the caller
    Image = None

SAMPLE_W, SAMPLE_H = 360, 640  # 1/3 of 1080x1920
GRID = 20                      # 18x32 tiles of 18px (= 54px on the 1080 canvas)


def empty_ratio(img, flat_std=7.0, ignore_top=0.0, ignore_bottom=0.0):
    """Fraction of tiles whose luminance std-dev is below flat_std (featureless flat colour)."""
    g = img.convert("L")
    w, h = g.size
    tile = max(4, w // GRID)
    y0, y1 = int(h * ignore_top), int(h * (1 - ignore_bottom))
    flat = total = 0
    for y in range(y0, y1 - tile + 1, tile):
        for x in range(0, w - tile + 1, tile):
            total += 1
            if ImageStat.Stat(g.crop((x, y, x + tile, y + tile))).stddev[0] < flat_std:
                flat += 1
    return flat / total if total else 0.0


def flagged_runs(samples, step, threshold, min_seconds):
    runs, start = [], None
    for i, s in enumerate(samples + [{"t": None, "empty": 0}]):
        over = s["t"] is not None and s["empty"] > threshold
        if over and start is None:
            start = i
        if not over and start is not None:
            seg = samples[start:i]
            duration = len(seg) * step
            if duration >= min_seconds:
                runs.append({"start": seg[0]["t"], "end": round(seg[-1]["t"] + step, 3), "seconds": round(duration, 3),
                             "maxEmpty": round(max(x["empty"] for x in seg), 3)})
            start = None
    return runs


def extract(video, every, folder):
    pattern = str(folder / "f%05d.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vf",
                    f"fps=1/{every},scale={SAMPLE_W}:{SAMPLE_H}:force_original_aspect_ratio=decrease,"
                    f"pad={SAMPLE_W}:{SAMPLE_H}:(ow-iw)/2:(oh-ih)/2", pattern], check=True)
    return sorted(folder.glob("f*.png"))


def sheet(frames, labels, colors, cols, path, thumb_w=180):
    thumb_h = thumb_w * 16 // 9
    rows = (len(frames) + cols - 1) // cols
    out = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 22)), "#111")
    d = ImageDraw.Draw(out)
    for i, (f, label, color) in enumerate(zip(frames, labels, colors)):
        im = Image.open(f).convert("RGB").resize((thumb_w, thumb_h))
        x, y = (i % cols) * thumb_w, (i // cols) * (thumb_h + 22)
        out.paste(im, (x, y))
        d.text((x + 4, y + thumb_h + 4), label, fill=color)
    out.save(path, quality=85)
    return path


CHECKLIST = """# 审美验收（AI逐项打分，1–5分）

先打开 `{contact}` 和 `{compare}`，与风格参考并排看完再打分。任一项低于4分即不通过：写出具体时间点和修改方案，改完重新渲染、重新运行本脚本。

| 项目 | 判断标准 | 分数 | 问题时间点 / 修改方案 |
|---|---|---|---|
| 画面饱满度 | 主视觉区被主图形/主图片占满；没有只剩一行字和大片空底的画面 | | |
| 质感对齐参考 | 参考里的材质、光、边框、物件图、标题字效在成片中有对应 | | |
| 图片风格统一 | 本片图片像同一套（画风、光线、色调一致），没有格格不入的图库照片 | | |
| 字幕 | 逐词高亮清楚，重点词突出，亮背景上可读，不压脸/主体 | | |
| 人物镜头 | 全屏有推近切与调色，切点自然；头像清楚不裁脸 | | |
| 动效节奏 | 入场有先后、有缓动，图片有缓推，没有长时间静止或同一种弹入 | | |
| 声音 | 背景音乐全程保持人声闪避时的低音量，停顿不回升，音效克制，无削波 | | |

脚本空白标记（仅供参考，平铺纯色背景也会被计入）：{runs}
"""


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--video", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path, help="new directory for frames, sheets and report")
    ap.add_argument("--every", type=float, default=0.5, help="sampling interval in seconds")
    ap.add_argument("--reference", nargs="*", type=Path, default=[], help="style reference images or a folder")
    ap.add_argument("--threshold", type=float, default=0.60, help="advisory: flag frames whose flat-empty ratio exceeds this")
    ap.add_argument("--min-seconds", type=float, default=1.0, help="flag only runs at least this long")
    ap.add_argument("--flat-std", type=float, default=7.0)
    ap.add_argument("--ignore-top", type=float, default=0.0, help="fraction of height to skip (e.g. platform UI band)")
    ap.add_argument("--ignore-bottom", type=float, default=0.0)
    a = ap.parse_args(argv)
    if Image is None:
        raise SystemExit("Pillow is required: pip install Pillow")
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg is required on PATH")
    if not a.video.is_file():
        raise SystemExit(f"video not found: {a.video}")
    if a.out.exists():
        raise SystemExit("output directory exists; choose a new one")
    a.out.mkdir(parents=True)
    frames_dir = a.out / "frames"
    frames_dir.mkdir()
    frames = extract(a.video, a.every, frames_dir)
    if not frames:
        raise SystemExit("no frames extracted")
    samples = []
    for i, f in enumerate(frames):
        e = empty_ratio(Image.open(f), a.flat_std, a.ignore_top, a.ignore_bottom)
        samples.append({"t": round(i * a.every, 3), "file": f.name, "empty": round(e, 3)})
    runs = flagged_runs(samples, a.every, a.threshold, a.min_seconds)
    labels = [f"{s['t']:.1f}s  empty {s['empty']:.0%}" for s in samples]
    colors = ["#ff5a4f" if s["empty"] > a.threshold else "#d8d8d8" for s in samples]
    contact = sheet(frames, labels, colors, 10, a.out / "contact-sheet.jpg")

    refs = []
    for r in a.reference:
        refs += sorted(p for p in r.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")) if r.is_dir() else [r]
    compare = None
    if refs:
        # Reference row on top, then evenly spaced frames from the reel underneath, same thumbnail size.
        pick = max(1, len(frames) // max(1, len(refs) * 2))
        chosen = frames[::pick][: len(refs) * 2]
        with tempfile.TemporaryDirectory() as tmp:
            norm = []
            for i, r in enumerate(refs):
                im = Image.open(r).convert("RGB")
                im.thumbnail((SAMPLE_W, SAMPLE_H))
                canvas = Image.new("RGB", (SAMPLE_W, SAMPLE_H), "#000")
                canvas.paste(im, ((SAMPLE_W - im.width) // 2, (SAMPLE_H - im.height) // 2))
                p = Path(tmp) / f"r{i}.png"
                canvas.save(p)
                norm.append(p)
            cols = len(refs)
            items = norm + chosen
            lab = [f"REF {r.name[:22]}" for r in refs] + [labels[frames.index(c)] for c in chosen]
            col = ["#7fb2ff"] * len(refs) + [colors[frames.index(c)] for c in chosen]
            compare = sheet(items, lab, col, cols, a.out / "reference-compare.jpg", thumb_w=240)

    mean = sum(s["empty"] for s in samples) / len(samples)
    report = {
        "video": str(a.video), "everySeconds": a.every, "samples": len(samples),
        "meanEmpty": round(mean, 3), "threshold": a.threshold, "flaggedRuns": runs,
        "contactSheet": contact.name, "referenceCompare": compare.name if compare else None,
        "frames": samples,
        "note": "flat-empty = featureless flat colour tiles; plain walls behind a full-screen speaker also count. "
                "Flagged runs need a visual decision; this metric does not replace looking at the sheets.",
    }
    (a.out / "review-checklist.md").write_text(CHECKLIST.format(contact=contact.name,
        compare=compare.name if compare else "（未提供参考图：用 --reference 传入风格参考）",
        runs=json.dumps(runs, ensure_ascii=False)), encoding="utf-8")
    (a.out / "visual-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: report[k] for k in ("samples", "meanEmpty", "flaggedRuns", "contactSheet", "referenceCompare")},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
