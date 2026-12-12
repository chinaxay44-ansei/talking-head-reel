#!/usr/bin/env python3
"""Lossless SRT import and caption validation. `**word**` marks emphasis keywords; word timings come from speech-timing.json."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata


class CaptionError(ValueError):
    pass


STAMP = r"(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})"
TIMING = re.compile(rf"^{STAMP}\s*-->\s*{STAMP}(?:\s+.*)?$")


def _milliseconds(parts):
    h, m, s, ms = map(int, parts)
    if m > 59 or s > 59:
        raise CaptionError("Minutes and seconds must be in 00..59.")
    return ((h * 60 + m) * 60 + s) * 1000 + ms


def _text_check(text, index):
    if not isinstance(text, str) or not text.strip():
        raise CaptionError(f"Caption {index}: empty/non-string text.")
    if any(c == "\ufffd" or (unicodedata.category(c) == "Cc" and c not in "\n\t") for c in text):
        raise CaptionError(f"Caption {index}: replacement/control character; inspect source encoding.")


def validate(captions, duration_ms=None, allow_overlap=False):
    if not isinstance(captions, list) or not captions:
        raise CaptionError("Expected a nonempty Caption[] array.")
    previous = None
    seen = {}
    duplicates = []
    for i, c in enumerate(captions, 1):
        if not isinstance(c, dict):
            raise CaptionError(f"Caption {i}: expected object.")
        _text_check(c.get("text"), i)
        a, b = c.get("startMs"), c.get("endMs")
        if isinstance(a, bool) or isinstance(b, bool) or not isinstance(a, (int, float)) or not isinstance(b, (int, float)):
            raise CaptionError(f"Caption {i}: timestamps must be numeric milliseconds.")
        if not (0 <= a < b) or not all(float(x) < float("inf") for x in (a, b)):
            raise CaptionError(f"Caption {i}: require finite 0 <= startMs < endMs.")
        if previous and (a < previous[0] or (not allow_overlap and a < previous[1])):
            raise CaptionError(f"Caption {i}: out of order or overlapping previous caption.")
        if duration_ms is not None and b > duration_ms + 1:
            raise CaptionError(f"Caption {i}: extends past media duration.")
        emphasis = c.get("emphasis")
        if emphasis is not None:
            if not isinstance(emphasis, list) or any(not isinstance(e, str) or not e.strip() or e not in c["text"] for e in emphasis):
                raise CaptionError(f"Caption {i}: emphasis must be a list of non-empty substrings of its text.")
        # Repeated phrases can be intentional. Surface them for review, do not delete.
        if c["text"] in seen:
            duplicates.append({"first": seen[c["text"]], "again": i, "text": c["text"]})
        else:
            seen[c["text"]] = i
        previous = (a, b)
    return {"count": len(captions), "endMs": captions[-1]["endMs"], "repeatedTextForReview": duplicates,
            "timing": "sentence boundaries only; no word timings inferred"}


def load_speech(path, duration_ms=None):
    """Load speech-timing.json (ASR word timings) for word-by-word captions; returns [{text,startMs,endMs}]."""
    data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if not isinstance(data, list) or not data:
        raise CaptionError("speech timing must be a nonempty array of {startMs,endMs}.")
    out, last = [], -1
    for i, w in enumerate(data, 1):
        if not isinstance(w, dict):
            raise CaptionError(f"Speech word {i}: expected object.")
        a, b = w.get("startMs"), w.get("endMs")
        if isinstance(a, bool) or isinstance(b, bool) or not isinstance(a, (int, float)) or not isinstance(b, (int, float)):
            raise CaptionError(f"Speech word {i}: startMs/endMs must be numbers.")
        if a < 0 or b < a or a < last:
            raise CaptionError(f"Speech word {i}: timings must be ordered and non-negative.")
        if duration_ms is not None and a > duration_ms + 1:
            raise CaptionError(f"Speech word {i}: starts after media end.")
        last = a
        item = {"startMs": int(round(a)), "endMs": int(round(b))}
        if isinstance(w.get("text"), str):
            item["text"] = w["text"]
        out.append(item)
    return out


EMPHASIS = re.compile(r"\*\*(.+?)\*\*", re.S)


def _split_emphasis(text, index):
    """`**keyword**` in an SRT line marks an emphasis keyword; markers are removed from the text."""
    found = [m.strip() for m in EMPHASIS.findall(text)]
    clean = EMPHASIS.sub(lambda m: m.group(1), text)
    if "**" in clean:
        raise CaptionError(f"SRT block {index}: unbalanced ** emphasis marker.")
    if any(not f or "\n" in f for f in found):
        raise CaptionError(f"SRT block {index}: emphasis must be non-empty and on one line.")
    return clean, list(dict.fromkeys(found))


def parse_srt(text):
    text = text.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    blocks = re.split(r"\n[ \t]*\n", text.strip("\n"))
    captions = []
    for i, block in enumerate(blocks, 1):
        lines = block.split("\n")
        if lines[0].strip().isdigit():
            lines = lines[1:]
        if not lines:
            raise CaptionError(f"SRT block {i}: missing timestamp.")
        match = TIMING.fullmatch(lines[0].strip())
        if not match:
            raise CaptionError(f"SRT block {i}: malformed timestamp.")
        a, b = _milliseconds(match.groups()[:4]), _milliseconds(match.groups()[4:])
        caption_text, emphasis = _split_emphasis("\n".join(lines[1:]), i)
        _text_check(caption_text, i)
        item = {"text": caption_text, "startMs": a, "endMs": b, "timestampMs": None, "confidence": None}
        if emphasis:
            item["emphasis"] = emphasis
        captions.append(item)
    validate(captions)
    return captions


def atomic_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".partial")
    partial.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    partial.replace(path)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    imp = sub.add_parser("import-srt", help="Preserve original sentence text and timestamps")
    imp.add_argument("--input", required=True, type=Path)
    imp.add_argument("--out", required=True, type=Path)
    imp.add_argument("--encoding", default="utf-8-sig")
    imp.add_argument("--overwrite", action="store_true")
    val = sub.add_parser("validate")
    val.add_argument("--input", required=True, type=Path)
    val.add_argument("--duration-ms", type=float)
    val.add_argument("--allow-overlap", action="store_true")
    args = parser.parse_args(argv)
    if args.command == "import-srt":
        raw = args.input.read_bytes()
        captions = parse_srt(raw.decode(args.encoding))
        source_hash = hashlib.sha256(raw).hexdigest()
        output = {"captions": captions, "sourceSha256": source_hash,
                  "timingBasis": "original-srt-sentence-boundaries"}
        if args.out.exists() and not args.overwrite:
            existing = json.loads(args.out.read_text(encoding="utf-8-sig"))
            if existing.get("sourceSha256") != source_hash or existing.get("captions") != captions:
                raise CaptionError("Output already exists with different content; choose another output or --overwrite.")
            print(json.dumps({"status": "reused", "file": str(args.out), **validate(captions)}, ensure_ascii=False))
            return
        atomic_json(args.out, output)
        print(json.dumps({"status": "imported", "file": str(args.out), **validate(captions)}, ensure_ascii=False))
    else:
        data = json.loads(args.input.read_text(encoding="utf-8-sig"))
        captions = data.get("captions") if isinstance(data, dict) else data
        print(json.dumps(validate(captions, args.duration_ms, args.allow_overlap), ensure_ascii=False))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except (CaptionError, OSError, UnicodeError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "message": str(error)}, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)
