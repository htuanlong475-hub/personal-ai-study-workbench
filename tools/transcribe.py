#!/usr/bin/env python3
"""transcribe.py - local speech-to-text bridge for the watch pipeline.

faster-whisper (CTranslate2) on CPU int8. No API key, audio never leaves the box.
Model weights are cached under tools/models (HF mirror by default, since
huggingface.co is unreliable from here).

Usage:
  python transcribe.py <media> --model small --language zh --out out.srt
  python transcribe.py <media> --json > out.json
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("HF_ENDPOINT", "https://hf-mirror.com")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

# This box exports NO_PROXY="...,::1,[::1]". httpx parses each entry as a URL and
# dies on "[::1]" ("Invalid port: ':1]'"), which kills huggingface_hub before it
# ever reaches the local cache. Drop the bracketed IPv6 literals.
for _k in ("NO_PROXY", "no_proxy"):
    _v = os.environ.get(_k)
    if _v and "[" in _v:
        os.environ[_k] = ",".join(p for p in _v.split(",") if "[" not in p)

MODEL_DIR = Path(__file__).parent / "models"


def stamp(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def fmt_mmss(sec: float) -> str:
    m, s = divmod(int(sec), 60)
    return f"{m:02d}:{s:02d}"


def main() -> int:
    ap = argparse.ArgumentParser(prog="transcribe")
    ap.add_argument("media", help="audio or video file")
    ap.add_argument("--model", default="small", help="tiny/base/small/medium/large-v3")
    ap.add_argument("--language", default=None, help="zh, en, ja … (auto when omitted)")
    ap.add_argument("--out", help="write SRT here")
    ap.add_argument("--json", action="store_true", help="print segments as JSON")
    ap.add_argument("--threads", type=int, default=0)
    ap.add_argument("--initial-prompt", default="",
                    help="bias the decoder; empty by default (a zh prompt was found to "
                         "collapse the first segments, so we normalise with opencc instead)")
    ap.add_argument("--keep-traditional", action="store_true",
                    help="skip the opencc t2s pass")
    args = ap.parse_args()

    from faster_whisper import WhisperModel

    media = Path(args.media)
    if not media.exists():
        raise SystemExit(f"missing media: {media}")

    cpu = os.cpu_count() or 4
    model = WhisperModel(args.model, device="cpu", compute_type="int8",
                         download_root=str(MODEL_DIR),
                         cpu_threads=args.threads or max(4, cpu // 2))
    print(f"[transcribe] model={args.model} threads={args.threads or max(4, cpu // 2)}",
          file=sys.stderr)
    segs, info = model.transcribe(
        str(media), language=args.language, vad_filter=True, beam_size=5,
        condition_on_previous_text=False,
        initial_prompt=args.initial_prompt or None,
    )

    t2s = None
    if args.language in (None, "zh") and not args.keep_traditional:
        try:
            from opencc import OpenCC
            t2s = OpenCC("t2s").convert
        except Exception:  # noqa: BLE001 - conversion is cosmetic
            print("[transcribe] opencc unavailable; leaving characters as decoded",
                  file=sys.stderr)

    rows = []
    for s in segs:
        text = s.text.strip()
        if t2s:
            text = t2s(text)
        if not text:
            continue
        rows.append({"start": round(s.start, 2), "end": round(s.end, 2), "text": text})
        print(f"[{fmt_mmss(s.start)}] {text}", file=sys.stderr)

    if args.out:
        lines = []
        for i, r in enumerate(rows, 1):
            lines += [str(i), f"{stamp(r['start'])} --> {stamp(r['end'])}", r["text"], ""]
        Path(args.out).write_text("\n".join(lines), encoding="utf-8")

    payload = {"media": str(media), "model": args.model,
               "language": info.language, "language_probability": round(info.language_probability, 3),
               "duration": round(info.duration, 1), "segments": rows}
    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(json.dumps({k: v for k, v in payload.items() if k != "segments"},
                         ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())