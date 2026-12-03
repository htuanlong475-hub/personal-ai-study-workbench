#!/usr/bin/env python3
"""Portable path and binary discovery for Study Workbench unified pipeline.

All paths resolve relative to the workbench root (sibling to study-vault/
and study-video-studio/) and respect environment variable overrides so the
repository runs cleanly across local Windows machines, WSL, macOS, and Linux
without hardcoded user-specific directories.
"""
from __future__ import annotations

import os
import shutil
import sys
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parent
WORKBENCH_ROOT = Path(
    os.environ.get("STUDY_WORKBENCH_ROOT") or PIPELINE_DIR.parent
).resolve()

VAULT_ROOT = Path(
    os.environ.get("STUDY_VAULT_ROOT") or (WORKBENCH_ROOT / "study-vault")
).resolve()

STUDIO_ROOT = Path(
    os.environ.get("STUDY_VIDEO_STUDIO_ROOT") or (WORKBENCH_ROOT / "study-video-studio")
).resolve()

TOOLS_DIR = Path(
    os.environ.get("STUDY_TOOLS_DIR") or (WORKBENCH_ROOT / "tools")
).resolve()

CACHE_ROOT = Path(
    os.environ.get("STUDY_CACHE_ROOT") or (WORKBENCH_ROOT / "video-cache")
).resolve()


def find_bili_cookies() -> Path | None:
    """Return the first existing Bilibili cookies file, if configured."""
    candidates: list[Path] = []
    if os.environ.get("BILI_COOKIES_FILE"):
        candidates.append(Path(os.environ["BILI_COOKIES_FILE"]))
    candidates.extend([
        TOOLS_DIR / "bili-cookies.txt",
        VAULT_ROOT / ".workbench" / "bili-cookies.txt",
        WORKBENCH_ROOT / "bili-cookies.txt",
    ])
    for c in candidates:
        if c.exists() and c.is_file():
            return c
    return None


def find_node_exe() -> str | None:
    """Resolve a usable node binary without assuming hardcoded user paths."""
    env_node = os.environ.get("STUDY_NODE") or os.environ.get("NODE_EXE")
    if env_node and Path(env_node).exists():
        return env_node
    found = shutil.which("node")
    if found:
        return found
    for c in [
        WORKBENCH_ROOT / "nodejs" / "node.exe",
        Path.home() / "AppData" / "Local" / "Programs" / "nodejs" / "node.exe",
        Path(r"C:\Program Files\nodejs\node.exe"),
    ]:
        if c.exists():
            return str(c)
    return None


def find_ffmpeg_exe() -> str | None:
    """Resolve optional external ffmpeg binary when needed by CLI downloaders."""
    env_ff = os.environ.get("STUDY_FFMPEG") or os.environ.get("FFMPEG_EXE")
    if env_ff and Path(env_ff).exists():
        return env_ff
    local_tool = TOOLS_DIR / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    if local_tool.exists():
        return str(local_tool)
    return shutil.which("ffmpeg")


def find_python_for_module(module_name: str) -> str | None:
    """Return a Python interpreter able to import ``module_name``.

    Checks the current interpreter first, then explicit env overrides and
    sibling project virtualenvs (e.g., an optional OCR virtualenv).
    """
    try:
        __import__(module_name)
        return sys.executable
    except Exception:
        pass

    candidates: list[str] = []
    for key in ("STUDY_OCR_PYTHON", "STUDY_PYTHON"):
        val = os.environ.get(key)
        if val and Path(val).exists():
            candidates.append(val)

    for rel in (
        WORKBENCH_ROOT / ".venv",
        WORKBENCH_ROOT / "learning-lab-v2" / ".venv",
        PIPELINE_DIR / ".venv",
    ):
        exe = rel / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
        if exe.exists():
            candidates.append(str(exe))

    for py in candidates:
        if Path(py).resolve() == Path(sys.executable).resolve():
            continue
        try:
            import subprocess
            res = subprocess.run(
                [py, "-c", f"import {module_name}"],
                capture_output=True,
                timeout=10,
            )
            if res.returncode == 0:
                return py
        except Exception:
            continue
    return None


def ensure_utf8_stdio() -> None:
    """Reconfigure stdout/stderr to UTF-8 on Windows pipes."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
