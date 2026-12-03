#!/usr/bin/env python3
"""douyin.py - download a Douyin video to a local mp4 (stdlib + ffmpeg only).

    python douyin.py info  <url-or-id>
    python douyin.py media <url-or-id> [--out-dir DIR] [--force]

Why this exists: douyin.com answers plain HTTP with a JS VM challenge
(`__ac_signature`), and headless Chrome lands on "验证码中间页". A real, headed
Chrome is the only thing that gets through. So we drive Chrome over CDP
(node dy_cdp.js), let the page's own player negotiate DASH, then read the
signed CDN URLs out of the Network log and mux them with ffmpeg.

Output (stdout, last line): JSON {aweme_id, title, duration, media, url}
Progress chatter goes to stderr so callers can parse stdout blindly.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
_ENV_NODE = os.environ.get("STUDY_NODE") or os.environ.get("NODE_EXE")
NODE = Path(
    _ENV_NODE
    or shutil.which("node")
    or (HERE.parent / "nodejs" / "node.exe")
)
if not NODE.exists():
    for _cand in [
        Path.home() / "AppData" / "Local" / "Programs" / "nodejs" / "node.exe",
        Path(r"C:\Program Files\nodejs\node.exe"),
    ]:
        if _cand.exists():
            NODE = _cand
            break
CACHE = Path(
    os.environ.get("STUDY_CACHE_ROOT")
    or os.environ.get("VLAB_CACHE")
    or (HERE.parent / "video-cache")
)
PROFILE = CACHE / ".dy-profile"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

ID_RE = re.compile(r"(?:/video/|/share/video/|modal_id=|aweme_id=)(\d{15,21})")

# cp936 is the Windows default for pipes; it mangles every Chinese title.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass


def log(*a) -> None:
    print(*a, file=sys.stderr, flush=True)


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
    kw.setdefault("env", env)
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                          errors="replace", **kw)


def aweme_id_of(source: str) -> str | None:
    m = ID_RE.search(source)
    if m:
        return m.group(1)
    if re.fullmatch(r"\d{15,21}", source.strip()):
        return source.strip()
    return None


def pick_streams(media: list[dict]) -> tuple[dict | None, dict | None]:
    vids = [m for m in media if m.get("isVideo") and m.get("url")]
    auds = [m for m in media if m.get("isAudio") and m.get("url")]

    def br(m):
        try:
            return int(m.get("br") or 0)
        except ValueError:
            return 0

    vids.sort(key=br, reverse=True)
    auds.sort(key=br, reverse=True)
    return (vids[0] if vids else None), (auds[0] if auds else None)


def grab(source: str, wait_ms: int = 35000) -> dict:
    """Drive Chrome and return the CDP probe result (raises on failure)."""
    if not NODE.exists():
        raise SystemExit(f"missing node: {NODE}")
    PROFILE.mkdir(parents=True, exist_ok=True)
    cmd = [str(NODE), "--experimental-websocket", str(HERE / "dy_cdp.js"), source,
           "--wait", str(wait_ms), "--settle", "3000", "--profile", str(PROFILE)]
    log(f"[douyin] driving chrome -> {source}")
    res = run(cmd, timeout=180)
    out = (res.stdout or "").strip()
    if not out:
        raise RuntimeError(f"cdp produced no output: {(res.stderr or '')[-400:]}")
    # node may print its experimental-WebSocket warning on stderr only, but be safe:
    return json.loads(out[out.index("{"):])


def download(url: str, dest: Path, referer: str = "https://www.douyin.com/") -> None:
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Referer": referer,
        "Accept": "*/*",
        "Accept-Language": "zh-CN,zh;q=0.9",
    })
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(req, timeout=60) as r, open(tmp, "wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        done = 0
        next_note = 0.2
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            f.write(chunk)
            done += len(chunk)
            if total and done / total >= next_note:
                log(f"[douyin]   {dest.name}: {done/1e6:.1f}/{total/1e6:.1f} MB ({done/total:.0%})")
                next_note += 0.2
    tmp.replace(dest)


def mux(video: Path, audio: Path | None, out: Path) -> None:
    if audio is None:
        if video != out:
            shutil.move(str(video), str(out))
        return
    try:
        import av  # PyAV lossless stream copy avoids Windows sandbox ffmpeg.exe crashes
        vin = av.open(str(video))
        ain = av.open(str(audio))
        vout = av.open(str(out), mode="w")
        vs_in = vin.streams.video[0]
        as_in = ain.streams.audio[0]
        vs_out = vout.add_stream_from_template(vs_in)
        as_out = vout.add_stream_from_template(as_in)
        for pkt in vin.demux(vs_in):
            if pkt.dts is None:
                continue
            pkt.stream = vs_out
            vout.mux(pkt)
        for pkt in ain.demux(as_in):
            if pkt.dts is None:
                continue
            pkt.stream = as_out
            vout.mux(pkt)
        vout.close()
        ain.close()
        vin.close()
        return
    except Exception:
        pass

    ff = shutil.which("ffmpeg") or str(HERE / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg"))
    res = run([ff, "-y", "-loglevel", "error", "-i", str(video), "-i", str(audio), "-c", "copy", str(out)])
    if res.returncode != 0 or not out.exists():
        raise SystemExit(f"mux failed: {res.stderr[-600:]}")


def probe(path: Path) -> dict:
    try:
        import av
        c = av.open(str(path))
        dur = float(c.duration) / av.time_base if c.duration else None
        v = c.streams.video[0] if c.streams.video else None
        out = {
            "duration": round(dur, 2) if dur else None,
            "width": v.width if v else None,
            "height": v.height if v else None,
        }
        c.close()
        return out
    except Exception:
        pass

    ffp = shutil.which("ffprobe") or str(HERE / ("ffprobe.exe" if os.name == "nt" else "ffprobe"))
    res = run([ffp, "-v", "error", "-show_entries",
               "format=duration:stream=codec_type,width,height", "-of", "json", str(path)])
    try:
        j = json.loads(res.stdout or "{}")
    except json.JSONDecodeError:
        return {}
    dur = j.get("format", {}).get("duration")
    v = next((s for s in j.get("streams", []) if s.get("codec_type") == "video"), {})
    return {"duration": float(dur) if dur else None,
            "width": v.get("width"), "height": v.get("height")}


def describe(probe_res: dict) -> dict:
    meta = probe_res.get("meta") or {}
    title = (meta.get("h1") or meta.get("ogTitle") or probe_res.get("title") or "").strip()
    return {"title": title or None, "page_url": probe_res.get("url")}


def resolve(source: str, attempts: int = 3) -> dict:
    """Open the page until the player has actually negotiated its streams."""
    last_err = None
    for i in range(1, attempts + 1):
        try:
            pr = grab(source)
        except Exception as e:  # noqa: BLE001 - surface whatever chrome said
            last_err = e
            log(f"[douyin] attempt {i}/{attempts} failed: {e}")
            time.sleep(2)
            continue

        media = pr.get("media") or []
        v, a = pick_streams(media)
        final_url = pr.get("url") or ""
        aid = aweme_id_of(final_url) or aweme_id_of(source)

        # 兜底：抖音的播放器有时在 CDP 连上之前就把视频请求发完了（media 为空），
        # 但 <video> 元素的 currentSrc 已经是一个可下载的签名直链。直接用。
        if not v:
            for vv in (pr.get("videos") or []):
                src = (vv.get("src") or "").strip()
                if src and not src.startswith("blob:") and ("douyinvod" in src or ".mp4" in src):
                    log(f"[douyin] network 没抓到流，改用 <video>.src ({len(src)} chars)")
                    v = {"url": src, "br": None, "isVideo": True, "_from_dom": True}
                    break

        # Short links land on the SSR share page, which has no player. Bounce to
        # the canonical watch page and try again.
        if (not v) and aid and "www.douyin.com/video/" not in final_url:
            log(f"[douyin] landed on {final_url} (no player) -> retry on canonical page")
            source = f"https://www.douyin.com/video/{aid}"
            last_err = RuntimeError("no media on share page")
            continue

        if v:
            info = describe(pr)
            info.update({"aweme_id": aid, "video": v, "audio": a,
                         "media_count": len(media), "nodes": pr.get("nodes")})
            return info
        last_err = RuntimeError(
            f"no video stream (nodes={pr.get('nodes')}, media={len(media)}, "
            f"body={(pr.get('bodyText') or '')[:80]!r})")
        log(f"[douyin] attempt {i}/{attempts}: {last_err}")
        time.sleep(2)
    raise SystemExit(f"douyin resolve failed: {last_err}")


def main() -> int:
    ap = argparse.ArgumentParser(prog="douyin")
    ap.add_argument("action", choices=["info", "media"])
    ap.add_argument("source")
    ap.add_argument("--out-dir", default=None)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    src = args.source.strip()
    # People paste the whole share card ("7.94 复制打开抖音… https://v.douyin.com/xxx/").
    m = re.search(r"https?://[^\s\u4e00-\u9fff]+", src)
    if m:
        src = m.group(0).rstrip("，。！？、）)】」》\"'")
    if not re.match(r"^https?://", src) and not re.fullmatch(r"\d{15,21}", src):
        raise SystemExit("need a douyin URL or aweme id")

    aid = aweme_id_of(src)
    if aid and not args.force:
        work = CACHE / f"dy_{aid}"
        cached = work / "source.mp4"
        if cached.exists():
            info = {"aweme_id": aid, "media": str(cached), "title": None,
                    "duration": None, "cached": True}
            info.update(probe(cached))
            # meta.json holds the human title; without it callers see "source".
            mj = work / "meta.json"
            if mj.exists():
                try:
                    saved = json.loads(mj.read_text(encoding="utf-8"))
                    info["title"] = saved.get("title")
                    info["page_url"] = saved.get("page_url")
                except json.JSONDecodeError:
                    pass
            print(json.dumps(info, ensure_ascii=False))
            return 0

    info = resolve(src)
    aid = info.get("aweme_id") or f"dy{int(time.time())}"
    work = Path(args.out_dir) if args.out_dir else CACHE / f"dy_{aid}"
    work.mkdir(parents=True, exist_ok=True)
    out = work / "source.mp4"

    if args.action == "info":
        print(json.dumps({"aweme_id": aid, "title": info.get("title"),
                          "page_url": info.get("page_url"),
                          "streams": info.get("media_count")}, ensure_ascii=False))
        return 0

    if out.exists() and not args.force:
        print(json.dumps({"aweme_id": aid, "media": str(out), "title": info.get("title"),
                          "page_url": info.get("page_url"), "cached": True}, ensure_ascii=False))
        return 0

    vp = work / "video.mp4"
    ap_ = work / "audio.m4a"
    log(f"[douyin] video br={info['video'].get('br')}  audio br={(info.get('audio') or {}).get('br')}")
    download(info["video"]["url"], vp)
    audio = info.get("audio")
    if audio:
        download(audio["url"], ap_)
    mux(vp, ap_ if audio else None, out)
    for junk in (vp, ap_):
        if junk.exists() and junk != out:
            junk.unlink()

    meta = probe(out)
    result = {"aweme_id": aid, "media": str(out), "title": info.get("title"),
              "page_url": info.get("page_url"), "url": src, **meta}
    (work / "meta.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())