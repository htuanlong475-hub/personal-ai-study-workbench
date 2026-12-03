#!/usr/bin/env python3
"""Sync expanded Study Workbench v3.5 files into this clean GitHub publication repo.

Strictly excludes secrets (data.json apiKey, .env, bili-cookies.txt), nested .git
folders, node_modules, huge rendered MP4/WAV deliverables, Syncthing drafts,
and cloned third-party showcase repos.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import tarfile
from datetime import datetime
from pathlib import Path

LOCAL_ROOT = Path(os.environ.get("STUDY_WORKBENCH_ROOT") or Path(__file__).resolve().parents[2])
REPO_ROOT = Path(__file__).resolve().parent

PRESERVE_TOP = {".git", ".gitignore", "README.md", "sync_from_local.py"}
NEVER_OVERWRITE_LOCAL = {"data.json", "data.example.json", ".env", "bili-cookies.txt", "workspace.json"}
SECRET_PATTERNS = [
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"gho_[A-Za-z0-9]{20,}"),
    re.compile(r"SESSDATA\s*[=:]\s*[A-Za-z0-9%]{12,}"),
]
FORBIDDEN_FILENAMES = {".env", "data.json", "bili-cookies.txt", "cookies.txt"}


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
    return total


def run_security_audit() -> None:
    """Abort if any secret token or private config leaked into the mirror repo."""
    hits: list[str] = []
    for p in REPO_ROOT.rglob("*"):
        if ".git" in p.parts or not p.is_file():
            continue
        rel = str(p.relative_to(REPO_ROOT))
        if p.name in FORBIDDEN_FILENAMES:
            hits.append(f"FORBIDDEN_FILE:{rel}")
            continue
        if p.suffix.lower() in {".py", ".mjs", ".js", ".ts", ".tsx", ".md", ".json", ".txt", ".css", ".html", ".yml", ".yaml"}:
            txt = p.read_text(encoding="utf-8", errors="ignore")
            for pat in SECRET_PATTERNS:
                if pat.search(txt):
                    hits.append(f"SECRET_MATCH:{rel}")
    if hits:
        raise SystemExit("❌ 安全审计拦截到敏感信息，已中止提交：\n  - " + "\n  - ".join(hits))


def _git(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-C", str(REPO_ROOT), *args],
        text=True,
        encoding="utf-8",
        errors="replace",
        capture_output=True,
        check=check,
    )


def cmd_save(message: str | None, push: bool = True) -> int:
    sync()
    run_security_audit()
    st = _git("status", "--porcelain")
    if not st.stdout.strip():
        print("✅ 工作区与最新存档完全一致，无需重复提交。")
        return 0

    _git("add", "-A")
    staged = _git("diff", "--cached", "--name-only").stdout.splitlines()
    for s in staged:
        name = Path(s).name
        if name in FORBIDDEN_FILENAMES or s.startswith(".env"):
            raise SystemExit(f"❌ 暂存区包含敏感文件，已中止: {s}")

    commit_msg = (message or "").strip() or f"chore(snapshot): {datetime.now().strftime('%Y-%m-%d %H:%M')}"
    _git("commit", "-m", commit_msg)
    sha = _git("rev-parse", "--short", "HEAD").stdout.strip()
    print(f"✅ 本地存档成功：[{sha}] {commit_msg}（变更 {len(staged)} 个文件）")

    if push:
        _git("push", "-u", "origin", "main")
        print(f"🚀 已推送到 GitHub origin/main（{sha}）")
    else:
        print("ℹ️ 已跳过远端推送（--no-push）。")
    return 0


def cmd_history(limit: int = 12) -> int:
    res = _git("log", f"-n{max(1, limit)}", "--date=format:%Y-%m-%d %H:%M", "--pretty=format:%h  %ad  %s")
    print("=== 最近工作台存档点（可用于 --restore <版本编号>） ===")
    print(res.stdout.strip() or "(暂无提交记录)")
    return 0


def _sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def cmd_restore(commit: str, target: str | None, apply: bool, local_root: Path | None = None) -> int:
    dest_root = (local_root or LOCAL_ROOT).resolve()
    norm_target = target.replace("\\", "/").strip("/") if target else None
    if norm_target and (".." in norm_target.split("/") or (norm_target.startswith(".") and norm_target != ".agents" and not norm_target.startswith(".agents/"))):
        raise SystemExit(f"❌ 非法恢复路径: {target}")

    # Verify commit resolves cleanly
    full_sha = _git("rev-parse", "--verify", f"{commit}^{{commit}}").stdout.strip()
    git_args = ["git", "-C", str(REPO_ROOT), "archive", "--format=tar", full_sha]
    if norm_target:
        git_args.append(norm_target)
    proc = subprocess.run(git_args, capture_output=True)
    if proc.returncode != 0:
        raise SystemExit(f"❌ 无法从存档 {commit} 提取内容: {proc.stderr.decode('utf-8', 'replace')}")

    plan: list[tuple[tarfile.TarInfo, bytes, Path, str]] = []
    with tarfile.open(fileobj=io.BytesIO(proc.stdout), mode="r:*") as tf:
        for member in tf.getmembers():
            if not member.isfile():
                continue
            rel = member.name.replace("\\", "/")
            if rel.startswith("./"):
                rel = rel[2:]
            rel = rel.lstrip("/")
            if not rel or rel in PRESERVE_TOP:
                continue
            parts = rel.split("/")
            if parts[0] in {"README.md", "sync_from_local.py", ".gitignore"}:
                continue
            if Path(rel).name in NEVER_OVERWRITE_LOCAL or ".workbench" in parts:
                continue
            dst = dest_root / Path(rel)
            data = tf.extractfile(member).read()
            if dst.exists():
                if hashlib.sha256(data).hexdigest() == _sha256_file(dst):
                    continue
                action = "overwrite"
            else:
                action = "create"
            plan.append((member, data, dst, action))

    if not plan:
        print(f"✅ 本地目录在 `{norm_target or '全量工作台'}` 范围内与存档 `{commit}` ({full_sha[:7]}) 完全一致，无需改动。")
        return 0

    print(f"📦 回档预览：存档 {full_sha[:7]} -> {dest_root}（涉及 {len(plan)} 个文件变更）：")
    for _, _, dst, action in plan[:30]:
        print(f"  [{action:9s}] {dst.relative_to(dest_root)}")
    if len(plan) > 30:
        print(f"  ... 其余 {len(plan) - 30} 个文件已省略")

    if not apply:
        print("\nℹ️ 当前为安全预览模式（未覆盖任何本地文件）。确认回档请追加 `--apply`；覆盖前会自动备份旧文件到 `.rollback-backups/`。")
        return 0

    backup_dir = dest_root / ".rollback-backups" / datetime.now().strftime("%Y%m%d_%H%M%S")
    backed = 0
    for _, data, dst, action in plan:
        rel = dst.relative_to(dest_root)
        if dst.exists():
            bkp = backup_dir / rel
            bkp.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(dst, bkp)
            backed += 1
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data)

    print(f"✅ 已安全回档 {len(plan)} 个文件到存档 {full_sha[:7]}！")
    if backed:
        print(f"🛡️ 被覆盖的 {backed} 个原文件已自动备份至：{backup_dir}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Study Workbench GitHub mirror sync, one-click save, and safe rollback")
    ap.add_argument("--save", nargs="?", const="", metavar="MSG", help="同步本地改动 + 安全审计 + git commit + git push")
    ap.add_argument("--no-push", action="store_true", help="配合 --save：仅做本地 Git 存档提交，不推远端")
    ap.add_argument("--history", nargs="?", type=int, const=12, metavar="N", help="查看最近 N 个可回档存档点")
    ap.add_argument("--restore", metavar="COMMIT", help="安全预览或回档到指定 Git commit（默认预览，加 --apply 生效）")
    ap.add_argument("--target", help="配合 --restore：只恢复指定子路径（如 pipeline/ 或 study-vault/...）")
    ap.add_argument("--apply", action="store_true", help="确认执行 --restore 写入（覆盖前自动备份到 .rollback-backups/）")
    ap.add_argument("--local-root", help="可选：覆盖本地根目录（主要供隔离冒烟测试使用）")
    args = ap.parse_args()

    if args.history is not None:
        return cmd_history(args.history)
    if args.restore:
        return cmd_restore(
            args.restore,
            target=args.target,
            apply=args.apply,
            local_root=Path(args.local_root) if args.local_root else None,
        )
    if args.save is not None:
        return cmd_save(args.save, push=not args.no_push)

    sync()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
