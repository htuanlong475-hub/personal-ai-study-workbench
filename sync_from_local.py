#!/usr/bin/env python3
"""Sync expanded Study Workbench v3.5 files into this clean GitHub publication repo.

Strictly excludes secrets (data.json apiKey, .env, bili-cookies.txt), nested .git
folders, node_modules, huge rendered MP4/WAV deliverables, Syncthing drafts,
and cloned third-party showcase repos.
"""
from __future__ import annotations

import json
import os
import shutil
from pathlib import Path

LOCAL_ROOT = Path(r"d:\agent")
REPO_ROOT = Path(__file__).resolve().parent

PRESERVE_TOP = {".git", ".gitignore", "README.md", "sync_from_local.py"}


def clean_target() -> None:
    for item in REPO_ROOT.iterdir():
        if item.name in PRESERVE_TOP:
            continue
        if item.is_dir():
            shutil.rmtree(item)
        else:
            item.unlink()


def copy_tree_filtered(src: Path, dst: Path, skip_dir_names: set[str], skip_file_names: set[str], skip_exts: set[str] | None = None) -> int:
    count = 0
    skip_exts = skip_exts or set()
    for dp, dns, fns in os.walk(src):
        dns[:] = [d for d in dns if d not in skip_dir_names]
        rel = Path(dp).relative_to(src)
        out_dir = dst / rel
        out_dir.mkdir(parents=True, exist_ok=True)
        for fn in fns:
            if fn in skip_file_names or fn.endswith((".tmp", ".bak", ".log", ".pyc")):
                continue
            fp = Path(dp) / fn
            if fp.suffix.lower() in skip_exts:
                continue
            shutil.copy2(fp, out_dir / fn)
            count += 1
    return count


def copy_file(src: Path, dst: Path) -> int:
    if not src.exists():
        return 0
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
    return 1


def write_sanitized_plugin_config(src_data_json: Path, dst_example: Path) -> None:
    dst_example.parent.mkdir(parents=True, exist_ok=True)
    data = {}
    if src_data_json.exists():
        raw = json.loads(src_data_json.read_text(encoding="utf-8-sig"))
        for k, v in raw.items():
            if k == "apiKey":
                data[k] = "YOUR_API_KEY_HERE"
            elif k == "apiBaseUrl":
                data[k] = "https://api.openai.com/v1"
            elif k in ("envFallbackPath", "skillsDir", "workspaceRoot"):
                data[k] = ""
            else:
                data[k] = v
    else:
        data = {
            "apiBaseUrl": "https://api.openai.com/v1",
            "apiKey": "YOUR_API_KEY_HERE",
            "model": "gpt-4o-mini",
            "envFallbackPath": "",
            "skillsDir": "",
            "workspaceRoot": "",
        }
    dst_example.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync() -> None:
    clean_target()
    total = 0

    # 0. Root Cloud AI Entrypoint & Node manifest
    for root_file in ["AGENTS.md", "CLAUDE.md", "package.json"]:
        total += copy_file(LOCAL_ROOT / root_file, REPO_ROOT / root_file)

    # 0.5. Unified End-to-End Pipeline (intake -> 4-track specs -> receive -> concept_cards)
    total += copy_tree_filtered(
        LOCAL_ROOT / "pipeline",
        REPO_ROOT / "pipeline",
        skip_dir_names={".git", "__pycache__", ".venv", "staging"},
        skip_file_names=set(),
        skip_exts={".pyc"},
    )

    # 1. study-vault (Obsidian console + courses + concepts + scripts + templates + custom plugin)
    v_src = LOCAL_ROOT / "study-vault"
    v_dst = REPO_ROOT / "study-vault"
    for folder in ["00_Dashboard", "01_Courses", "02_Concepts", "03_Daily", "_inbox", "_scripts", "_templates", "Excalidraw"]:
        total += copy_tree_filtered(
            v_src / folder,
            v_dst / folder,
            skip_dir_names={".git", "__pycache__", ".trash"},
            skip_file_names=set(),
        )
    # Obsidian core settings (lightweight) + self-built plugin only (sanitized!)
    obs_src = v_src / ".obsidian"
    obs_dst = v_dst / ".obsidian"
    for cfg in ["app.json", "appearance.json", "community-plugins.json", "core-plugins.json"]:
        total += copy_file(obs_src / cfg, obs_dst / cfg)
    plug_src = obs_src / "plugins" / "study-workbench-bridge"
    plug_dst = obs_dst / "plugins" / "study-workbench-bridge"
    for pfile in ["manifest.json", "main.js", "styles.css"]:
        total += copy_file(plug_src / pfile, plug_dst / pfile)
    write_sanitized_plugin_config(plug_src / "data.json", plug_dst / "data.example.json")
    total += 1

    # 2. study-video-studio (Core + 3 packs + engine source + slim docs + dist zips + research + UI viewers)
    s_src = LOCAL_ROOT / "study-video-studio"
    s_dst = REPO_ROOT / "study-video-studio"
    for top_md in ["README.md", "VISUAL_CUSTOMIZATION_GUIDE.md"]:
        total += copy_file(s_src / top_md, s_dst / top_md)
    for folder in ["core", "packs", "scripts", "dist"]:
        total += copy_tree_filtered(
            s_src / folder,
            s_dst / folder,
            skip_dir_names={".git", "__pycache__"},
            skip_file_names=set(),
        )
    # Engine (skip node_modules, .remotion, out, tmp, rendered audio wavs)
    total += copy_tree_filtered(
        s_src / "engine",
        s_dst / "engine",
        skip_dir_names={"node_modules", ".remotion", "out", ".contact_tmp", "v11_gsv_tmp", "__pycache__"},
        skip_file_names=set(),
        skip_exts={".wav", ".mp4"},
    )
    # Workspace deliverables (research docs, decision studio HTML, contact sheets, showcase UI without 409MB third-party clones)
    w_src = s_src / "workspace"
    w_dst = s_dst / "workspace"
    total += copy_tree_filtered(
        w_src / "motion_research",
        w_dst / "motion_research",
        skip_dir_names={".git", "__pycache__"},
        skip_file_names=set(),
    )
    for wf in [
        "motion_decision_studio.html",
        "Math-Demo-E01_contact_sheet.png",
        "Psych-Demo-E01_contact_sheet.png",
        "CHAPTER_INDEX.md",
        "pipeline_state.json",
    ]:
        total += copy_file(w_src / wf, w_dst / wf)

    us_src = w_src / "upstream_showcases"
    us_dst = w_dst / "upstream_showcases"
    for uf in [
        "index.html",
        "hyperframes_player.html",
        "core_components_preview.html",
        "discipline_packs_preview.html",
        "start_showcase.py",
        "打开原厂样片放映厅.bat",
        "manifest_hyperframes.json",
        "manifest_vibe_magic.json",
        "manifest_engines.json",
        "real-gsap/package.json",
        "real-gsap/package-lock.json",
        "real-gsap/gsap_real_plugins_showcase.html",
    ]:
        total += copy_file(us_src / uf, us_dst / uf)

    # 3. Study Workbench dedicated Agent Skills
    for sk in ["study-ingest", "study-workbench-system", "study-companion", "study-text-lesson", "video-triage", "gsv-tts"]:
        total += copy_tree_filtered(
            LOCAL_ROOT / ".agents" / "skills" / sk,
            REPO_ROOT / ".agents" / "skills" / sk,
            skip_dir_names={".git", "__pycache__", "node_modules"},
            skip_file_names=set(),
        )

    # 4. Companion CLI adapters + Mobile study bundle (no cookies, no binaries, no model weights)
    for tfile in ["transcribe.py", "douyin.py", "dy_cdp.js"]:
        total += copy_file(LOCAL_ROOT / "tools" / tfile, REPO_ROOT / "tools" / tfile)
    total += copy_file(
        LOCAL_ROOT / "exports" / "运动适应双系统_手机学习包_基础+进阶全8课.zip",
        REPO_ROOT / "exports" / "运动适应双系统_手机学习包_基础+进阶全8课.zip",
    )

    print(f"Synced {total} clean files into {REPO_ROOT}")


if __name__ == "__main__":
    sync()
