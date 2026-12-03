#!/usr/bin/env python3
"""Unified video/audio intake adapter (Bilibili, YouTube, Douyin, Local MP4).

Handles subtitle extraction, local Whisper fallback, and PyAV keyframe extraction
without invoking crashing external ffmpeg.exe binaries in restricted sandboxes.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent.parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from paths import CACHE_ROOT, TOOLS_DIR, VAULT_ROOT, find_bili_cookies, find_ffmpeg_exe, find_python_for_module


def is_bilibili_url(src: str) -> bool:
    return bool(re.search(r"bilibili\.com|b23\.tv|\bBV[0-9A-Za-z]{10}\b", src, re.I))


def is_youtube_url(src: str) -> bool:
    return bool(re.search(r"youtube\.com|youtu\.be", src, re.I))


def is_douyin_url(src: str) -> bool:
    return bool(re.search(r"douyin\.com|iesdouyin\.com", src, re.I))


def parse_srt_text(raw: str) -> list[dict[str, Any]]:
    text = raw.lstrip("\ufeff").replace("\r\n", "\n")
    blocks = re.split(r"\n{2,}", text)
    segs: list[dict[str, Any]] = []

    def to_sec(ts: str) -> float:
        parts = [float(x) for x in ts.strip().replace(",", ".").split(":")]
        if len(parts) == 3:
            return parts[0] * 3600 + parts[1] * 60 + parts[2]
        if len(parts) == 2:
            return parts[0] * 60 + parts[1]
        return 0.0

    for b in blocks:
        lines = [ln.strip() for ln in b.split("\n") if ln.strip()]
        ts_idx = next((i for i, ln in enumerate(lines) if "-->" in ln), -1)
        if ts_idx == -1:
            continue
        start_s, end_s = [p.strip().split()[0] for p in lines[ts_idx].split("-->")[:2]]
        start = to_sec(start_s)
        end = max(start + 0.2, to_sec(end_s))
        body = " ".join(lines[ts_idx + 1 :])
        body = re.sub(r"<[^>]+>", "", body).strip()
        if not body:
            continue
        if segs and segs[-1]["text"] == body:
            segs[-1]["end"] = end
            continue
        segs.append({"start": start, "end": end, "text": body})
    return segs


def fmt_mmss(sec: float) -> str:
    s = max(0, int(sec))
    h, s = divmod(s, 3600)
    m, r = divmod(s, 60)
    return f"{h:02d}:{m:02d}:{r:02d}" if h else f"{m:02d}:{r:02d}"


def extract_frames_pyav(video_path: Path, frames_dir: Path, count: int = 16, max_width: int = 640) -> list[str]:
    import av

    frames_dir.mkdir(parents=True, exist_ok=True)
    container = av.open(str(video_path))
    if not container.streams.video:
        container.close()
        return []
    dur = float(container.duration) / av.time_base if container.duration else 0.0
    if dur <= 0:
        container.close()
        return []

    saved: list[str] = []
    timestamps = [int(i * dur / max(1, count)) for i in range(max(1, count))]
    for t in timestamps:
        try:
            container.seek(int(t * av.time_base), any_frame=False, backward=True)
            frame = next(container.decode(video=0))
            img = frame.to_image()
            if img.width > max_width:
                img = img.resize((max_width, int(img.height * max_width / img.width)))
            out_path = frames_dir / f"f_{t:04d}s.jpg"
            img.save(str(out_path), quality=80)
            saved.append(str(out_path))
        except Exception:
            continue
    container.close()
    return saved


def _run_whisper(media_path: Path, out_srt: Path, model: str = "small", lang: str | None = None) -> list[dict[str, Any]]:
    transcribe_py = TOOLS_DIR / "transcribe.py"
    if not transcribe_py.exists():
        raise FileNotFoundError(f"未找到本地离线转写脚本: {transcribe_py}")
    py_exe = find_python_for_module("faster_whisper") or sys.executable
    cmd = [py_exe, str(transcribe_py), str(media_path), "--model", model, "--out", str(out_srt)]
    if lang:
        cmd.extend(["--language", lang])
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
    proc = subprocess.run(cmd, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 or not out_srt.exists():
        raise RuntimeError(f"Whisper 转写失败: {proc.stderr.strip()}")
    return parse_srt_text(out_srt.read_text(encoding="utf-8", errors="replace"))


def extract_media(
    source: str,
    out_dir: Path,
    page: int = 1,
    whisper_model: str = "small",
    lang: str | None = None,
    frames_count: int = 16,
    skip_download: bool = False,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    frames_dir = out_dir / "frames"
    media_file: Path | None = None
    title = ""
    author = ""
    duration_sec = 0.0
    source_url = source
    segs: list[dict[str, Any]] = []
    sub_source = "none"
    pages_catalog: list[dict[str, Any]] = []

    p_obj = Path(source)
    if p_obj.exists() and p_obj.is_file():
        media_file = p_obj.resolve()
        title = media_file.stem
        source_url = str(media_file)
        for cand in (
            media_file.with_suffix(".srt"),
            media_file.with_name(f"{media_file.stem}.zh.srt"),
            media_file.with_suffix(".vtt"),
        ):
            if cand.exists():
                segs = parse_srt_text(cand.read_text(encoding="utf-8", errors="replace"))
                sub_source = f"sidecar:{cand.name}"
                break
    elif is_bilibili_url(source):
        bili_py = VAULT_ROOT / "_scripts" / "bili_fetch.py"
        if not bili_py.exists():
            raise FileNotFoundError(f"未找到 B 站拉取器: {bili_py}")
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
        cookies = find_bili_cookies()
        if cookies:
            env["BILI_COOKIES_FILE"] = str(cookies)

        info_res = subprocess.run(
            [sys.executable, str(bili_py), "info", source],
            env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", check=True,
        )
        meta = json.loads(info_res.stdout)
        title = meta.get("title", "B站视频")
        author = meta.get("uploader", "")
        pages_catalog = meta.get("pages", [])
        target_p = next((p for p in pages_catalog if p.get("page") == page), None)
        if target_p:
            duration_sec = float(target_p.get("duration") or 0)
            if len(pages_catalog) > 1:
                title = f"{title} - P{page:02d} {target_p.get('part', '')}"
        source_url = meta.get("url", source)

        srt_path = out_dir / f"bili_p{page:02d}.srt"
        sub_res = subprocess.run(
            [sys.executable, str(bili_py), "subs", source, "--page", str(page), "--out", str(srt_path)],
            env=env, capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        if sub_res.returncode == 0 and srt_path.exists() and srt_path.stat().st_size > 10:
            segs = parse_srt_text(srt_path.read_text(encoding="utf-8", errors="replace"))
            if segs:
                sub_source = "bilibili-official"

        if not skip_download:
            m_res = subprocess.run(
                [sys.executable, str(bili_py), "media", source, "--page", str(page), "--out-dir", str(out_dir), "--skip-existing"],
                env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", check=True,
            )
            last_line = [ln for ln in m_res.stdout.splitlines() if ln.strip()][-1]
            media_file = Path(json.loads(last_line)["mp4"])

    elif is_youtube_url(source):
        yt_py = find_python_for_module("yt_dlp") or sys.executable
        base_cmd = [yt_py, "-m", "yt_dlp", "--write-subs", "--write-auto-subs", "--sub-langs", "zh-Hans,zh-CN,zh,en", "--convert-subs", "srt"]
        if skip_download:
            subprocess.run(
                [*base_cmd, "--skip-download", "--write-info-json", "-o", str(out_dir / "yt.%(ext)s"), source],
                capture_output=True, text=True, encoding="utf-8", errors="replace",
            )
        else:
            ff = find_ffmpeg_exe()
            extra = ["--ffmpeg-location", ff] if ff else []
            subprocess.run(
                [*base_cmd, *extra, "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best", "--merge-output-format", "mp4", "--write-info-json", "-o", str(out_dir / "yt.%(ext)s"), source],
                check=True, capture_output=True, text=True, encoding="utf-8", errors="replace",
            )
            mp4s = list(out_dir.glob("*.mp4"))
            if mp4s:
                media_file = mp4s[0]
        info_jsons = list(out_dir.glob("*.info.json"))
        if info_jsons:
            j = json.loads(info_jsons[0].read_text(encoding="utf-8", errors="replace"))
            title = j.get("title", source)
            author = j.get("uploader", "")
            duration_sec = float(j.get("duration") or 0)
        srts = sorted(out_dir.glob("*.srt"))
        picked = next((s for s in srts if ".zh" in s.name.lower()), None) or (srts[0] if srts else None)
        if picked:
            segs = parse_srt_text(picked.read_text(encoding="utf-8", errors="replace"))
            if segs:
                sub_source = f"youtube:{picked.name}"

    elif is_douyin_url(source):
        dy_py = TOOLS_DIR / "douyin.py"
        if not dy_py.exists():
            raise FileNotFoundError(f"未找到抖音采集适配器: {dy_py}")
        dy_out = CACHE_ROOT / "douyin_intake"
        dy_out.mkdir(parents=True, exist_ok=True)
        proc = subprocess.run(
            [sys.executable, str(dy_py), "media", source, "--out-dir", str(dy_out)],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        lines = [ln for ln in proc.stdout.splitlines() if ln.strip()]
        if lines:
            meta = json.loads(lines[-1])
            title = meta.get("title", "抖音视频")
            duration_sec = float(meta.get("duration") or 0)
            cand = Path(meta.get("media", ""))
            if cand.exists():
                media_file = cand
    else:
        raise ValueError(f"无法识别的媒体来源: {source}")

    if not segs and media_file and media_file.exists():
        whisper_srt = out_dir / "transcript.whisper.srt"
        segs = _run_whisper(media_file, whisper_srt, model=whisper_model, lang=lang)
        sub_source = f"whisper:{whisper_model}"

    frame_paths: list[str] = []
    if media_file and media_file.exists() and frames_count > 0:
        if media_file.suffix.lower() in (".mp4", ".mkv", ".mov", ".webm"):
            try:
                frame_paths = extract_frames_pyav(media_file, frames_dir, count=frames_count)
            except Exception:
                frame_paths = []

    transcript_lines = [f"- [{fmt_mmss(s['start'])}–{fmt_mmss(s['end'])}] {s['text']}" for s in segs]
    header = [
        f"# {title or '视频素材'}",
        "",
        f"- **来源**：{source_url}",
        f"- **作者**：{author or '未知'}",
        f"- **时长**：{fmt_mmss(duration_sec) if duration_sec else '未知'}",
        f"- **字幕源**：{sub_source}（共 {len(segs)} 条）",
    ]
    if pages_catalog and len(pages_catalog) > 1:
        header.append(f"- **合集分 P 数**：共 {len(pages_catalog)} P（本次已抽取 P{page:02d}）")
    md = "\n".join(header) + "\n\n## 带时间戳逐字稿\n\n" + ("\n".join(transcript_lines) if transcript_lines else "（暂无字幕）")

    return {
        "kind": "media",
        "title": title or "视频素材",
        "author": author,
        "source_url": source_url,
        "duration_sec": duration_sec,
        "subtitle_source": sub_source,
        "segment_count": len(segs),
        "media_path": str(media_file) if media_file else "",
        "pages_count": len(pages_catalog) or 1,
        "char_count": len(md),
        "markdown": md,
        "frame_paths": frame_paths,
    }
