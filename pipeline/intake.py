#!/usr/bin/env python3
"""Unified Raw Material Intake CLI for Personal AI Study Workbench.

Automatically detects input type (document / web URL / video URL / local media / folder)
and extracts a clean, Cloud-AI-ready bundle (`source.md` + `intake_manifest.json` + optional `frames/`).

Usage:
  python pipeline/intake.py "<file_or_url_or_dir>"
  python pipeline/intake.py "https://www.bilibili.com/video/BV..." --page 1 --skip-download
  python pipeline/intake.py "lecture.pdf" --out "./staging/lecture" --ocr
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from paths import CACHE_ROOT, ensure_utf8_stdio
from adapters.doc_extract import extract_document
from adapters.media_fetch import (
    extract_media,
    is_bilibili_url,
    is_douyin_url,
    is_youtube_url,
)
from adapters.web_extract import extract_web_url

DOC_EXTS = {".pdf", ".pptx", ".docx", ".epub", ".md", ".txt", ".markdown"}
MEDIA_EXTS = {".mp4", ".mkv", ".mov", ".webm", ".m4a", ".mp3", ".wav", ".flac"}


def slugify(text: str, max_len: int = 48) -> str:
    clean = re.sub(r"https?://", "", text)
    clean = re.sub(r"[^\w\u4e00-\u9fff-]+", "-", clean).strip("-_")
    if not clean:
        clean = "source-" + hashlib.sha1(text.encode("utf-8", errors="ignore")).hexdigest()[:8]
    return clean[:max_len]


def is_url(s: str) -> bool:
    return bool(re.match(r"^https?://", s.strip(), re.I)) or is_bilibili_url(s) or is_douyin_url(s)


def detect_mode(source: str, explicit_mode: str) -> str:
    if explicit_mode != "auto":
        return explicit_mode
    p = Path(source)
    if p.exists():
        if p.is_dir():
            return "dir"
        ext = p.suffix.lower()
        if ext in DOC_EXTS:
            return "doc"
        if ext in MEDIA_EXTS:
            return "media"
    if is_bilibili_url(source) or is_youtube_url(source) or is_douyin_url(source):
        return "media"
    if is_url(source):
        return "web"
    raise ValueError(f"无法识别输入类型（既不是存在的本地文件/目录，也不是支持的 URL）: {source}")


def suggest_routes(result: dict[str, Any], source: str) -> list[str]:
    kind = result.get("kind", "")
    chars = int(result.get("char_count") or 0)
    if kind == "media":
        pages = int(result.get("pages_count") or 1)
        dur = float(result.get("duration_sec") or 0)
        if pages > 1 or dur > 1800:
            return ["external-video", "video-triage"]
        return ["video-triage", "text-and-concepts"]
    if kind == "web":
        return ["text-and-concepts", "video-triage"]
    if kind in ("pdf", "pptx", "docx", "epub", "text"):
        if chars > 12000:
            return ["text-and-concepts (多课拆分)", "video-studio (若偏重动态机制)"]
        return ["text-and-concepts"]
    return ["text-and-concepts"]


def build_source_markdown(result: dict[str, Any], raw_input: str, out_dir: Path) -> str:
    routes = suggest_routes(result, raw_input)
    frames = result.get("frame_paths") or []
    meta_lines = [
        "---",
        "intake_bundle: true",
        f'title: "{str(result.get("title", "未命名资料")).replace(chr(34), chr(92) + chr(34))}"',
        f"kind: {result.get('kind', 'unknown')}",
        f'source: "{raw_input.replace(chr(34), chr(92) + chr(34))}"',
        f"char_count: {result.get('char_count', 0)}",
        f"needs_ocr: {'true' if result.get('needs_ocr') else 'false'}",
        f"suggested_routes: [{', '.join(routes)}]",
        f"extracted_at: {datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}",
        "---",
        "",
    ]
    notices: list[str] = []
    if result.get("needs_ocr") and not result.get("ocr_applied"):
        notices.append(
            f"> [!warning] 检测到扫描版 PDF（平均每页仅 {result.get('avg_chars_per_page', 0)} 字符），"
            f"已渲染 {len(frames)} 张页面 PNG 至 `{out_dir / 'frames'}`；"
            "可直接把这些图片连同本文件交给多模态云端 AI 识图，或安装 `requirements-ocr.txt` 后加 `--ocr` 本地识别。"
        )
    if result.get("blocked_hint"):
        notices.append(f"> [!warning] {result['blocked_hint']}")
    if frames and result.get("kind") == "media":
        notices.append(f"> 🎞️ 已提取 {len(frames)} 帧关键画面至 `{out_dir / 'frames'}`，供与逐字稿交叉校对。")

    notice_block = ("\n".join(notices) + "\n\n") if notices else ""
    return "\n".join(meta_lines) + notice_block + result.get("markdown", "")


def main() -> int:
    ensure_utf8_stdio()
    ap = argparse.ArgumentParser(description="Study Workbench Unified Raw Material Intake")
    ap.add_argument("source", help="Local file/folder path or URL (PDF/PPTX/DOCX/EPUB/MD/Web/Bilibili/YouTube/Douyin/MP4)")
    ap.add_argument("--mode", choices=["auto", "doc", "web", "media", "dir"], default="auto")
    ap.add_argument("--out", help="Output bundle directory (default: video-cache/intake/<slug>)")
    ap.add_argument("--page", type=int, default=1, help="Bilibili multi-P page number")
    ap.add_argument("--skip-download", action="store_true", help="Fetch subtitles/metadata only when possible")
    ap.add_argument("--model", default="small", help="Whisper model size when audio transcription is needed")
    ap.add_argument("--lang", default=None, help="Language hint for Whisper (zh, en, ...)")
    ap.add_argument("--frames", type=int, default=16, help="Number of video keyframes to extract (0 to skip)")
    ap.add_argument("--ocr", action="store_true", help="Run local Marker OCR on scanned PDFs if installed")
    ap.add_argument("--max-scan-pages", type=int, default=24, help="Max scanned PDF pages to export as PNG")
    ap.add_argument("--json", action="store_true", help="Print compact JSON manifest summary at the end")
    args = ap.parse_args()

    mode = detect_mode(args.source, args.mode)
    slug = slugify(Path(args.source).stem if Path(args.source).exists() else args.source)
    out_dir = Path(args.out).resolve() if args.out else (CACHE_ROOT / "intake" / slug).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    frames_dir = out_dir / "frames"

    if mode == "doc":
        result = extract_document(
            Path(args.source).resolve(),
            frames_dir=frames_dir,
            use_ocr=args.ocr,
            max_scan_pages=args.max_scan_pages,
        )
    elif mode == "web":
        result = extract_web_url(args.source)
    elif mode == "media":
        result = extract_media(
            args.source,
            out_dir=out_dir,
            page=args.page,
            whisper_model=args.model,
            lang=args.lang,
            frames_count=args.frames,
            skip_download=args.skip_download,
        )
    elif mode == "dir":
        src_dir = Path(args.source).resolve()
        files = sorted(
            f for f in src_dir.iterdir()
            if f.is_file() and f.suffix.lower() in DOC_EXTS
        )
        if not files:
            raise SystemExit(f"目录中没有可提取的文档文件 ({', '.join(sorted(DOC_EXTS))}): {src_dir}")
        chunks = []
        total_chars = 0
        all_frames: list[str] = []
        for idx, fp in enumerate(files, 1):
            sub_res = extract_document(fp, frames_dir=frames_dir / fp.stem, use_ocr=args.ocr)
            total_chars += sub_res.get("char_count", 0)
            all_frames.extend(sub_res.get("frame_paths") or [])
            chunks.append(f"# [{idx}/{len(files)}] {fp.name}\n\n{sub_res.get('markdown', '')}")
        result = {
            "kind": "bundle",
            "title": src_dir.name,
            "char_count": total_chars,
            "needs_ocr": False,
            "markdown": "\n\n---\n\n".join(chunks),
            "frame_paths": all_frames,
        }
    else:
        raise SystemExit(f"不支持的模式: {mode}")

    source_md_path = out_dir / "source.md"
    source_md_path.write_text(build_source_markdown(result, args.source, out_dir), encoding="utf-8")

    manifest = {
        "title": result.get("title", slug),
        "kind": result.get("kind"),
        "source": args.source,
        "source_md": str(source_md_path),
        "frames_dir": str(frames_dir) if (result.get("frame_paths") or []) else "",
        "frame_count": len(result.get("frame_paths") or []),
        "char_count": result.get("char_count", 0),
        "needs_ocr": bool(result.get("needs_ocr", False)),
        "suggested_routes": suggest_routes(result, args.source),
    }
    manifest_path = out_dir / "intake_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(manifest, ensure_ascii=False))
    else:
        print(f"✅ 原始资料已提取清洗 -> {source_md_path}")
        print(f"   类型: {manifest['kind']} | 字符数: {manifest['char_count']} | 关键帧: {manifest['frame_count']}")
        print(f"   建议分流: {', '.join(manifest['suggested_routes'])}")
        print("\n--- 下一步：把下面这句话 + 上述 source.md 发给云端 AI ---")
        print(
            "请阅读 GitHub 仓库里的 `AGENTS.md`，按其中流程帮我分诊并处理我发给你的原始资料（来自 `source.md`），"
            "最后按 `AGENTS.md` 规定的 `===WB_FILE: ... ===` 多文件块或 `.zip` 包交还给我。"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
