#!/usr/bin/env python3
"""GSV 合成 —— skill 的主入口。

自动找服务（没有就拉起），合成音频，输出单行 JSON。

    python say.py "要说的文本"                        # 默认角色
    python say.py "文本" --preset kafka               # 指定角色
    python say.py "文本" --preset kafka -o out.wav    # 指定输出
    python say.py --batch lines.txt --outdir out/     # 批量，一个角色
    python say.py --batch multi.txt --outdir out/     # 批量，可逐行指定角色

批量文件格式（每行一条）：
    默认角色：    文本内容
    指定角色：    kafka|文本内容
    # 开头的行是注释，空行跳过

输出（成功）：
    {"ok": true, "file": "...", "preset": "kafka", ..., "spoken": 2, "failed": 0}
输出（失败）：
    {"ok": false, "error": "...", "hint": "..."}
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import svc  # noqa: E402

OUT_DIR = r"D:\agent\GPT-SoVITS\out\skill"
TIMEOUT = 300  # CPU 推理慢，别用默认 30 秒


def _post(url, obj, timeout=TIMEOUT):
    data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data)
    req.add_header("Content-Type", "application/json")
    with svc._opener().open(req, timeout=timeout) as r:
        return r.status, r.read(), dict(r.headers)


def _wav_meta(body):
    import struct
    if len(body) < 44 or body[:4] != b"RIFF":
        return None
    try:
        sr = struct.unpack("<I", body[24:28])[0]
        n = struct.unpack("<I", body[40:44])[0]
        return {"sample_rate": sr, "duration_s": round(n / (2 * sr), 2)}
    except Exception:
        return None


def synth_one(base, text, preset=None, out=None, speed=1.0, seed=None):
    payload = {"text": text}
    if preset:
        payload["preset"] = preset
    if speed and float(speed) != 1.0:
        payload["speed"] = float(speed)
    if seed is not None:
        payload["seed"] = int(seed)

    t0 = time.time()
    try:
        status, body, headers = _post(base + "/say", payload)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        hint = "看服务端日志"
        try:
            d = json.loads(raw)
            if "未知角色" in d.get("error", ""):
                hint = "角色名不对，用 `python svc.py presets` 查准确 slug"
            elif "text is required" in d.get("error", ""):
                hint = "文本为空"
        except Exception:
            pass
        return {"ok": False, "error": f"HTTP {e.code}: {raw[:200]}", "hint": hint}
    except Exception as e:
        return {"ok": False, "error": f"{type(e).__name__}: {e}",
                "hint": "服务可能挂了，跑 `python svc.py status` 确认"}

    meta = _wav_meta(body)
    if not meta:
        return {"ok": False, "error": "返回的不是 wav",
                "detail": body[:200].decode("utf-8", "replace")}

    out = out or os.path.join(OUT_DIR, f"{preset or 'default'}_{int(time.time()*1000)%100000}.wav")
    os.makedirs(os.path.dirname(os.path.abspath(out)) or ".", exist_ok=True)
    with open(out, "wb") as f:
        f.write(body)

    return {
        "ok": True,
        "file": os.path.abspath(out),
        "bytes": len(body),
        "preset": headers.get("X-Preset") or preset or "(default)",
        "sample_rate": meta["sample_rate"],
        "duration_s": meta["duration_s"],
        "elapsed_s": round(time.time() - t0, 1),
        "text": text,
    }


def parse_batch(path):
    items, default_preset = [], None
    with open(path, encoding="utf-8-sig") as f:
        for lineno, line in enumerate(f, 1):
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            if s.lower().startswith("default:"):
                default_preset = s.split(":", 1)[1].strip()
                continue
            if "|" in s:
                slug, text = s.split("|", 1)
                items.append({"preset": slug.strip(), "text": text.strip(),
                              "line": lineno})
            else:
                items.append({"preset": default_preset, "text": s, "line": lineno})
    return items


def main():
    ap = argparse.ArgumentParser(description="GSV 语音合成")
    ap.add_argument("text", nargs="?", default=None)
    ap.add_argument("--preset", default=None)
    ap.add_argument("-o", "--out", default=None)
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--batch", default=None, help="批量文件路径")
    ap.add_argument("--outdir", default=None, help="批量输出目录")
    ap.add_argument("--port", type=int, default=None)
    args = ap.parse_args()

    # --- 找服务 ---
    if args.port:
        info = svc.probe(args.port) or svc.ensure(args.port)
    else:
        info = svc.find_live()
        if not info:
            print(json.dumps({
                "ok": False, "error": "语音服务没在跑",
                "hint": "先跑 `python scripts/svc.py ensure`（约 60-90 秒），再重试",
            }, ensure_ascii=False))
            return 1
    base = info["base_url"]

    # --- 批量 ---
    if args.batch:
        if not os.path.isfile(args.batch):
            print(json.dumps({"ok": False, "error": f"批量文件不存在: {args.batch}"},
                             ensure_ascii=False))
            return 1
        items = parse_batch(args.batch)
        if not items:
            print(json.dumps({"ok": False, "error": "批量文件里没有有效行"},
                             ensure_ascii=False))
            return 1
        outdir = args.outdir or OUT_DIR
        os.makedirs(outdir, exist_ok=True)

        results, t0 = [], time.time()
        for i, it in enumerate(items):
            name = f"{i:03d}_{it['preset'] or 'default'}.wav"
            r = synth_one(base, it["text"], it["preset"],
                          os.path.join(outdir, name), args.speed, args.seed)
            r["index"] = i
            r["line"] = it["line"]
            results.append(r)
            mark = "ok" if r["ok"] else "FAIL"
            print(f"  [{i+1}/{len(items)}] {mark} {name} "
                  f"{r.get('duration_s','')}s {r.get('elapsed_s','')}s", file=sys.stderr)

        okn = sum(1 for r in results if r["ok"])
        print(json.dumps({
            "ok": okn == len(results),
            "count": len(results), "spoken": okn, "failed": len(results) - okn,
            "total_elapsed_s": round(time.time() - t0, 1),
            "outdir": os.path.abspath(outdir),
            "results": results,
        }, ensure_ascii=False, indent=2))
        return 0 if okn == len(results) else 1

    # --- 单句 ---
    text = (args.text or "").strip()
    if not text:
        print(json.dumps({"ok": False, "error": "文本为空",
                          "hint": "用法: python say.py \"要说的文本\" --preset kafka"},
                         ensure_ascii=False))
        return 1

    r = synth_one(base, text, args.preset, args.out, args.speed, args.seed)
    print(json.dumps(r, ensure_ascii=False))
    return 0 if r["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
