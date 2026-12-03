#!/usr/bin/env python3
"""Study Video Studio · 一键渲染关键帧拼图 Contact Sheet 审片工具.
为指定分集自动抽取每个核心镜头的高潮帧（u ≈ 0.65），拼成一张 3 列高分辨率 Contact Sheet PNG，
供 AI 多模态自审与人类 5 秒验收画面质感（彻底杜绝盲写翻车）。

用法：
  python scripts/render_contact_sheet.py --episode Math-Demo-E01 --out ../workspace/Math-Demo-E01_contact_sheet.png
"""
import argparse
import json
import math
import os
import shutil
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]


def find_browser() -> str:
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/google-chrome",
    ]
    for c in candidates:
        if Path(c).exists():
            return c
    return ""


def find_npx() -> str:
    for c in [
        r"C:\Users\Mechrevo\AppData\Local\Programs\nodejs\npx.cmd",
        shutil.which("npx") or "",
    ]:
        if c and Path(c).exists():
            return c
    return "npx"


def compute_shot_frames(tl: dict, ratio: float = 0.68) -> list[dict]:
    fps = int(tl.get("fps", 30))
    bpm = float(tl.get("bpm", 120))
    fpb = round((60.0 / bpm) * fps)
    cursor = 0
    picks = []
    for sh in tl.get("shots", []):
        beats = max(2, int(sh.get("beats", 8)))
        dur = beats * fpb
        f = cursor + max(1, min(dur - 2, int(dur * ratio)))
        picks.append({
            "shotId": sh.get("shotId", f"S{len(picks)+1:02d}"),
            "frame": f,
            "subtitle": (sh.get("subtitleText") or sh.get("ttsText") or "")[:36],
        })
        cursor += dur
    return picks


def stitch_grid(frames_info: list[dict], out_path: Path, cols: int = 3) -> None:
    from PIL import Image, ImageDraw

    imgs = []
    for info in frames_info:
        im = Image.open(info["png"]).convert("RGB")
        im = im.resize((640, 360), Image.Resampling.LANCZOS)
        imgs.append((info, im))

    rows = math.ceil(len(imgs) / cols)
    pad = 16
    bar_h = 34
    cell_w = 640
    cell_h = 360 + bar_h
    canvas_w = cols * cell_w + (cols + 1) * pad
    canvas_h = rows * cell_h + (rows + 1) * pad
    sheet = Image.new("RGB", (canvas_w, canvas_h), (20, 22, 28))
    draw = ImageDraw.Draw(sheet)

    for idx, (info, im) in enumerate(imgs):
        r, c = divmod(idx, cols)
        x = pad + c * (cell_w + pad)
        y = pad + r * (cell_h + pad)
        sheet.paste(im, (x, y))
        draw.rectangle([x, y + 360, x + cell_w, y + cell_h], fill=(32, 36, 44))
        draw.text((x + 10, y + 368), f"{info['shotId']}  @frame {info['frame']}", fill=(235, 240, 248))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    ap.add_argument("--out", default="")
    ap.add_argument("--max-frames", type=int, default=9)
    ap.add_argument("--ratio", type=float, default=0.68)
    ap.add_argument("--scale", type=float, default=0.5)
    ap.add_argument("--keep-individual", action="store_true")
    args = ap.parse_args()

    tl_path = BASE / "src" / "episodes" / args.episode / "timeline.json"
    if not tl_path.exists():
        print(f"Missing timeline: {tl_path}", file=sys.stderr)
        return 1
    tl = json.loads(tl_path.read_text(encoding="utf-8"))
    ep_id = tl.get("episodeId") or args.episode

    # Ensure Root.tsx is fresh
    subprocess.run([sys.executable, str(BASE / "scripts" / "gen_root.py")], cwd=str(BASE), check=True)

    picks = compute_shot_frames(tl, ratio=args.ratio)
    if len(picks) > args.max_frames:
        step = (len(picks) - 1) / (args.max_frames - 1)
        picks = [picks[round(i * step)] for i in range(args.max_frames)]

    tmp_dir = BASE / ".contact_tmp" / args.episode
    tmp_dir.mkdir(parents=True, exist_ok=True)
    browser = find_browser()
    npx = find_npx()

    # Bundle once via remotion still or reuse? Remotion CLI still accepts --frame; to keep fast we pass --scale
    env = os.environ.copy()
    node_dir = str(Path(npx).parent)
    if node_dir and node_dir not in env.get("PATH", ""):
        env["PATH"] = node_dir + os.pathsep + env.get("PATH", "")

    # Bundle ONCE so 7-9 frames render 5x faster!
    bundle_dir = tmp_dir / "bundle"
    if bundle_dir.exists():
        shutil.rmtree(bundle_dir)
    print("Bundling Remotion project once...")
    subprocess.run(
        [npx, "remotion", "bundle", "src/index.ts", f"--out-dir={bundle_dir}", "--log=error"],
        cwd=str(BASE), env=env, check=True,
    )

    for item in picks:
        png = tmp_dir / f"{item['shotId']}_f{item['frame']}.png"
        item["png"] = png
        cmd = [
            npx, "remotion", "still", str(bundle_dir), ep_id, str(png),
            f"--frame={item['frame']}", f"--scale={args.scale}", "--log=error",
        ]
        if browser:
            cmd.append(f"--browser-executable={browser}")
        print(f"Rendering {item['shotId']} (frame {item['frame']})...")
        subprocess.run(cmd, cwd=str(BASE), env=env, check=True)

    out_path = Path(args.out) if args.out else (BASE.parent / "workspace" / f"{args.episode}_contact_sheet.png")
    stitch_grid(picks, out_path, cols=min(3, len(picks)))
    print(f"Contact sheet saved: {out_path}")

    if not args.keep_individual:
        shutil.rmtree(tmp_dir, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
