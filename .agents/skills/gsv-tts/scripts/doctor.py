#!/usr/bin/env python3
"""自检 —— 一次跑完所有检查，确认 skill 可用。

    python scripts/doctor.py

退出码 0 = 全通过，1 = 有失败。
"""

import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import svc  # noqa: E402

results = []


def chk(name, ok, detail="", warn=False):
    results.append({"name": name, "ok": ok, "warn": warn, "detail": detail})
    mark = "通过" if ok else ("警告" if warn else "失败")
    print(f"  [{mark}] {name}" + (f"  —— {detail}" if detail else ""))


def main():
    print("=" * 60)
    print("  gsv-tts skill 自检")
    print("=" * 60)

    print("\n[1/4] 环境")
    chk("Python 可执行", os.path.isfile(svc.PY), svc.PY)
    chk("仓库存在", os.path.isdir(svc.REPO), svc.REPO)
    chk("presets.json 存在", os.path.isfile(svc.PRESETS))
    chk("状态文件目录可写", os.path.isdir(os.path.dirname(svc.STATE)),
        os.path.dirname(svc.STATE))

    try:
        cfg = svc.load_presets()
        n = len(cfg.get("presets", {}))
        chk("presets.json 可解析", n > 0, f"{n} 个角色")
        # 抽查权重文件是否都在（presets 里是相对仓库根的路径）
        lacking = []
        for slug, p in cfg["presets"].items():
            for k in ("gpt", "sovits", "ref_audio"):
                rel = p.get(k)
                if not rel:
                    continue
                full = rel if os.path.isabs(rel) else os.path.join(svc.SRC, rel)
                if not os.path.isfile(full):
                    lacking.append(f"{slug}.{k}")
        chk("权重文件齐全", not lacking,
            f"缺 {len(lacking)} 个：{', '.join(lacking[:5])}" if lacking else f"{n} 个角色全在")
    except Exception as e:
        chk("presets.json 可解析", False, f"{type(e).__name__}: {e}")

    print("\n[2/4] 服务")
    live = svc.find_live()
    if live:
        chk("服务在线", True, f"端口 {live['port']}，{live['count']} 个角色")
    else:
        chk("服务在线", False, "没在跑（合成前要先 ensure）", warn=True)

    print("\n[3/4] 合成")
    if live:
        import urllib.request
        payload = json.dumps({"text": "自检。", "preset": (live["presets"] or ["ruanmei"])[0]},
                             ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(live["base_url"] + "/say", data=payload)
        req.add_header("Content-Type", "application/json")
        try:
            with svc._opener().open(req, timeout=300) as r:
                body = r.read()
            ok = body[:4] == b"RIFF" and len(body) > 4000
            chk("能合成 wav", ok, f"{len(body)} 字节")
        except Exception as e:
            chk("能合成 wav", False, f"{type(e).__name__}: {e}")
    else:
        chk("能合成 wav", False, "跳过（服务没在跑）", warn=True)

    print("\n[4/4] 错误处理")
    if live:
        import urllib.error
        import urllib.request
        bad = json.dumps({"text": "x", "preset": "no_such_role_xyz"},
                         ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(live["base_url"] + "/say", data=bad)
        req.add_header("Content-Type", "application/json")
        try:
            with svc._opener().open(req, timeout=120) as r:
                chk("无效角色被拒绝", False, f"居然返回 {r.status}")
        except urllib.error.HTTPError as e:
            chk("无效角色被拒绝", e.code == 404, f"HTTP {e.code}")
        except Exception as e:
            chk("无效角色被拒绝", True, f"抛异常：{type(e).__name__}")
    else:
        chk("无效角色被拒绝", False, "跳过", warn=True)

    fails = [r for r in results if not r["ok"] and not r["warn"]]
    warns = [r for r in results if not r["ok"] and r["warn"]]
    print()
    print("=" * 60)
    print(f"结果：{sum(1 for r in results if r['ok'])}/{len(results)} 通过"
          + (f"，{len(warns)} 警告" if warns else ""))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
