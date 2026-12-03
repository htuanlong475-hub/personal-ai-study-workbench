#!/usr/bin/env python3
"""GSV 语音服务管理 —— 供 skill 调用。

这个脚本解决 skill 最核心的问题：调用之前服务在不在？不在就拉起来。

    python svc.py status          # 看哪个端口活着（JSON）
    python svc.py ensure          # 保证有一个可用服务，返回 base_url
    python svc.py stop            # 关掉本 skill 拉起的服务
    python svc.py presets         # 角色清单（中文名 + slug）

所有输出都是单行 JSON，方便 agent 直接解析。
退出码：0 成功 / 1 失败。
"""

import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

# ------------------------------------------------------------------ 配置
REPO = r"D:\agent\GPT-SoVITS"
PY = os.path.join(REPO, "venv", "Scripts", "python.exe")
KIT = os.path.join(REPO, "agent-kit")
SRC = os.path.join(REPO, "GPT-SoVITS")       # 真正跑模型的仓库根
GATEWAY = os.path.join(KIT, "26-multi.py")   # 常驻网关（云端也用它）
LOCAL = os.path.join(KIT, "27-local.py")     # 本机专用服务
PRESETS = os.path.join(KIT, "presets.json")

# 优先用已存在的端口。9882 是用户日常开的那个，9890 是本机备用
# 环境变量 GSV_PORTS 可覆盖（逗号分隔），便于测试或换端口
_default_ports = [9882, 9890]
_env_ports = os.environ.get("GSV_PORTS", "").strip()
CANDIDATES = (
    [int(p) for p in _env_ports.split(",") if p.strip().isdigit()]
    if _env_ports else _default_ports
)
START_PORT = int(os.environ.get("GSV_PORT", "0")) or (CANDIDATES[-1] if CANDIDATES else 9890)
BOOT_TIMEOUT = 180         # 冷启动最多等 3 分钟

# 状态文件不能放 skill 目录：skills/ 对 Python 进程是只读的（会导致 PermissionError），
# 系统 TEMP 同样被拦。仓库 out/ 是确定可写的位置。
STATE = os.path.join(REPO, "out", "gsv_tts_state.json")


def _opener():
    # 本机服务不走代理；某些代理软件会劫持 127.0.0.1
    return urllib.request.build_opener(urllib.request.ProxyHandler({}))


def probe(port, timeout=5):
    """探测某端口上的 GSV 服务。返回 dict 或 None。"""
    try:
        with _opener().open(f"http://127.0.0.1:{port}/health", timeout=timeout) as r:
            d = json.loads(r.read())
        if d.get("ok") and d.get("presets"):
            return {
                "port": port,
                "base_url": f"http://127.0.0.1:{port}",
                "presets": d["presets"],
                "count": len(d["presets"]),
                "current": d.get("current"),
                "device": d.get("device", "cpu"),
                "uptime_s": d.get("uptime_s"),
            }
    except Exception:
        pass
    return None


def find_live():
    for p in CANDIDATES:
        info = probe(p)
        if info:
            return info
    return None


def load_presets():
    with open(PRESETS, encoding="utf-8-sig") as f:
        return json.load(f)


def labels():
    """slug -> 中文名，用于给 agent 提示。"""
    try:
        cfg = load_presets()
        return {k: v.get("label", k) for k, v in cfg["presets"].items()}
    except Exception:
        return {}


def _read_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _write_state(d):
    try:
        with open(STATE, "w", encoding="utf-8") as f:
            json.dump(d, f)
    except Exception:
        pass


def ensure(port=START_PORT):
    """保证有可用服务。已在跑就直接返回；没有就后台起一个并等到就绪。"""
    live = find_live()
    if live:
        live["started"] = False
        return live

    if not os.path.isfile(PY):
        raise RuntimeError(f"找不到 Python: {PY}")
    script = LOCAL if os.path.isfile(LOCAL) else GATEWAY
    if not os.path.isfile(script):
        raise RuntimeError(f"找不到服务脚本: {script}")

    log = os.path.join(REPO, "out", f"svc_{port}.log")
    os.makedirs(os.path.dirname(log), exist_ok=True)

    env = dict(os.environ)
    env["PYTHONIOENCODING"] = "utf-8"
    # 用 DETACHED 让服务在 agent 退出后继续活着
    flags = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    with open(log, "ab") as lf:
        proc = subprocess.Popen(
            [PY, script, "--port", str(port)],
            cwd=KIT, stdout=lf, stderr=lf, stdin=subprocess.DEVNULL,
            env=env, creationflags=flags,
        )

    _write_state({"pid": proc.pid, "port": port, "log": log, "started_at": time.time()})

    deadline = time.time() + BOOT_TIMEOUT
    while time.time() < deadline:
        info = probe(port)
        if info:
            info["started"] = True
            info["pid"] = proc.pid
            info["log"] = log
            return info
        if proc.poll() is not None:
            raise RuntimeError(
                f"服务启动失败（退出码 {proc.returncode}），日志：{log}。"
                f"常见原因：模型文件缺失、端口被占、依赖没装全。"
            )
        time.sleep(3)

    raise RuntimeError(
        f"等了 {BOOT_TIMEOUT} 秒服务还没就绪（日志 {log}）。"
        "CPU 冷启动通常 60-90 秒，超时说明真出问题了，别重试，去看日志。"
    )


def _port_owner(port):
    """找真正监听该端口的 PID。

    Popen 返回的是父进程，但 27-local.py 里会再 fork 一个子进程真正 bind，
    所以光杀父进程端口不会释放。这里从 netstat 反查真实 owner。
    """
    try:
        out = subprocess.run(["netstat", "-ano", "-p", "TCP"],
                             capture_output=True, text=True, timeout=15).stdout
    except Exception:
        return None
    for line in out.splitlines():
        parts = line.split()
        if len(parts) >= 5 and parts[1].endswith(f":{port}") and parts[3] == "LISTENING":
            try:
                return int(parts[4])
            except ValueError:
                pass
    return None


def _kill(pid, label=""):
    try:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)],
                       capture_output=True, timeout=20)
        return True
    except Exception:
        return False


def stop(ports=None):
    """停掉本 skill 拉起的服务。父进程和端口 owner 都杀，确保端口释放。

    ports 只给指定端口，避免误杀用户自己开着的 9882。
    """
    st = _read_state()
    killed = []
    targets = ports or CANDIDATES

    # 1. 状态里记的 PID（父进程）
    pid = st.get("pid")
    if pid and _kill(pid):
        killed.append(pid)

    # 2. 端口实际 owner（子进程）
    for port in targets:
        owner = _port_owner(port)
        if owner and owner not in killed:
            if _kill(owner):
                killed.append(owner)

    if not killed:
        return {"ok": True, "stopped": False,
                "reason": "没有本 skill 拉起过的服务记录，也没有端口被占"}

    _write_state({})
    # 等端口真正释放
    for _ in range(20):
        if not any(_port_owner(p) for p in targets):
            break
        time.sleep(0.5)

    still = [p for p in targets if _port_owner(p)]
    return {"ok": not still, "stopped": True, "killed": killed,
            "still_listening": still}


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"

    if cmd == "status":
        live = find_live()
        if live:
            live["labels"] = labels()
            print(json.dumps({"ok": True, **live}, ensure_ascii=False))
            return 0
        print(json.dumps({"ok": False, "running": False,
                          "hint": "服务没在跑。用 `python svc.py ensure` 拉起，约 60-90 秒。"},
                         ensure_ascii=False))
        return 0

    if cmd == "ensure":
        port = int(sys.argv[2]) if len(sys.argv) > 2 else START_PORT
        try:
            info = ensure(port)
        except Exception as e:
            print(json.dumps({"ok": False, "error": str(e)}, ensure_ascii=False))
            return 1
        info["labels"] = labels()
        print(json.dumps({"ok": True, **info}, ensure_ascii=False))
        return 0

    if cmd == "stop":
        # 支持 `stop 9890` 只停指定端口，避免误杀用户自己开着的服务
        ports = [int(sys.argv[2])] if len(sys.argv) > 2 else None
        r = stop(ports)
        print(json.dumps(r, ensure_ascii=False))
        return 0 if r.get("ok") else 1

    if cmd == "presets":
        live = find_live()
        if not live:
            print(json.dumps({"ok": False, "error": "服务没在跑，先 ensure"},
                             ensure_ascii=False))
            return 1
        lab = labels()
        rows = [{"slug": s, "label": lab.get(s, s)} for s in sorted(live["presets"])]
        print(json.dumps({"ok": True, "count": len(rows), "presets": rows,
                          "base_url": live["base_url"]}, ensure_ascii=False))
        return 0

    print(json.dumps({"ok": False, "error": f"未知命令 {cmd}",
                      "commands": ["status", "ensure", "stop", "presets"]},
                     ensure_ascii=False))
    return 1


if __name__ == "__main__":
    sys.exit(main())
