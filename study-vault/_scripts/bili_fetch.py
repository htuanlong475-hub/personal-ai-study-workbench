#!/usr/bin/env python3
"""bili_fetch.py - Multi-P Bilibili fetcher with PyAV remux (no ffmpeg.exe required).

Subcommands:
  info  <url|bvid>                               -> JSON with full pages[] list
  media <url|bvid> --page N --out-dir DIR        -> downloads page N video+audio, remuxes via PyAV to .mp4
  subs  <url|bvid> --page N --out FILE           -> writes official/AI .srt if available
"""
from __future__ import annotations

import argparse
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
API = "https://api.bilibili.com"
_REPO_ROOT = Path(__file__).resolve().parent.parent.parent
COOKIES_FILE = next(
    (
        p for p in [
            Path(os.environ["BILI_COOKIES_FILE"]) if os.environ.get("BILI_COOKIES_FILE") else None,
            _REPO_ROOT / "tools" / "bili-cookies.txt",
            _REPO_ROOT / "study-vault" / ".workbench" / "bili-cookies.txt",
        ]
        if p and p.exists()
    ),
    _REPO_ROOT / "tools" / "bili-cookies.txt",
)


def bvid_of(source: str) -> str:
    m = re.search(r"(BV[0-9A-Za-z]{10})", source)
    if not m:
        raise SystemExit(f"no BV id found in: {source}")
    return m.group(1)


class BiliClient:
    def __init__(self) -> None:
        self.jar = http.cookiejar.MozillaCookieJar()
        self.raw_cookie_header = ""
        if COOKIES_FILE.exists():
            try:
                self.jar.load(str(COOKIES_FILE), ignore_discard=True, ignore_expires=True)
            except Exception:
                txt = COOKIES_FILE.read_text(encoding="utf-8", errors="ignore").strip()
                lines = [ln.strip() for ln in txt.splitlines() if ln.strip() and not ln.strip().startswith("#")]
                pairs = []
                for ln in lines:
                    if "=" in ln:
                        for seg in ln.split(";"):
                            if "=" in seg:
                                k, v = seg.split("=", 1)
                                pairs.append((k.strip(), v.strip()))
                    else:
                        pairs.append(("SESSDATA", ln))
                for k, v in pairs:
                    c = http.cookiejar.Cookie(
                        version=0, name=k, value=v, port=None, port_specified=False,
                        domain=".bilibili.com", domain_specified=True, domain_initial_dot=True,
                        path="/", path_specified=True, secure=False, expires=None,
                        discard=True, comment=None, comment_url=None, rest={}, rfc2109=False
                    )
                    self.jar.set_cookie(c)
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.referer = "https://www.bilibili.com/"

    def _headers(self, referer: str | None = None) -> dict:
        h = {
            "User-Agent": UA,
            "Referer": referer or self.referer,
            "Accept-Language": "zh-CN,zh;q=0.9",
        }
        if self.raw_cookie_header:
            h["Cookie"] = self.raw_cookie_header
        return h

    def _get(self, url: str, referer: str | None = None):
        req = urllib.request.Request(url, headers=self._headers(referer))
        with self.opener.open(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def open_page(self, bvid: str) -> None:
        page = f"https://www.bilibili.com/video/{bvid}/"
        self.referer = page
        req = urllib.request.Request(page, headers=self._headers(page))
        with self.opener.open(req, timeout=60) as resp:
            resp.read(4096)

    def view(self, bvid: str) -> dict:
        self.open_page(bvid)
        res = self._get(f"{API}/x/web-interface/view?bvid={bvid}")
        if res.get("code") != 0:
            raise SystemExit(f"view failed: {res.get('code')} {res.get('message')}")
        d = res["data"]
        pages = [
            {
                "page": p["page"],
                "cid": p["cid"],
                "part": p.get("part") or f"P{p['page']}",
                "duration": p.get("duration") or 0,
            }
            for p in (d.get("pages") or [])
        ]
        if not pages:
            pages = [{"page": 1, "cid": d["cid"], "part": d["title"], "duration": d.get("duration") or 0}]
        return {
            "bvid": bvid,
            "aid": d["aid"],
            "title": d["title"],
            "duration": d.get("duration") or 0,
            "uploader": d.get("owner", {}).get("name") or "",
            "url": f"https://www.bilibili.com/video/{bvid}/",
            "pages": pages,
        }

    def page_streams(self, bvid: str, cid: int) -> dict:
        # Prefer high-quality AVC/HEVC MP4 dash streams (qn=80 -> 1080p if logged in, else 64/32)
        pu = self._get(f"{API}/x/player/playurl?bvid={bvid}&cid={cid}&fnval=16&qn=80&fourk=1")
        if pu.get("code") != 0:
            raise SystemExit(f"playurl failed: {pu.get('code')} {pu.get('message')}")
        dash = pu["data"].get("dash") or {}
        vids = dash.get("video") or []
        auds = dash.get("audio") or []
        # Prefer AVC (codecid 7) at highest resolution/bandwidth for 100% Electron HTML5 playback
        avc_vids = [v for v in vids if v.get("codecid") == 7] or vids
        best_v = max(avc_vids, key=lambda x: (x.get("height", 0), x.get("bandwidth", 0))) if avc_vids else None
        best_a = max(auds, key=lambda x: x.get("bandwidth", 0)) if auds else None
        return {
            "quality": pu["data"].get("quality"),
            "video": {
                "id": best_v.get("id"),
                "width": best_v.get("width"),
                "height": best_v.get("height"),
                "codecid": best_v.get("codecid"),
                "url": best_v.get("baseUrl") or best_v.get("base_url"),
            } if best_v else None,
            "audio": {
                "id": best_a.get("id"),
                "url": best_a.get("baseUrl") or best_a.get("base_url"),
            } if best_a else None,
        }

    def page_subtitles(self, bvid: str, cid: int) -> list[dict]:
        p = self._get(f"{API}/x/player/v2?bvid={bvid}&cid={cid}")
        subs = (p.get("data", {}).get("subtitle", {}) or {}).get("subtitles", []) or []
        out = []
        for s in subs:
            u = s.get("subtitle_url") or ""
            if u.startswith("//"):
                u = "https:" + u
            if u:
                out.append({"lang": s.get("lan"), "label": s.get("lan_doc"), "url": u})
        return out

    def download(self, url: str, dest: Path, attempts: int = 8) -> None:
        dest.parent.mkdir(parents=True, exist_ok=True)
        last = None
        for i in range(attempts):
            have = dest.stat().st_size if dest.exists() else 0
            headers = {"User-Agent": UA, "Referer": self.referer}
            if have:
                headers["Range"] = f"bytes={have}-"
            req = urllib.request.Request(url, headers=headers)
            try:
                with self.opener.open(req, timeout=240) as resp:
                    resuming = have > 0 and getattr(resp, "status", 200) == 206
                    mode = "ab" if resuming else "wb"
                    with open(dest, mode) as fh:
                        while True:
                            chunk = resp.read(1 << 20)
                            if not chunk:
                                break
                            fh.write(chunk)
                if dest.stat().st_size > 0:
                    return
            except urllib.error.HTTPError as exc:
                if exc.code == 416 and have > 0:
                    return
                last = exc
            except Exception as exc:
                last = exc
            time.sleep(min(2 ** i, 12))
        raise RuntimeError(f"download failed after {attempts} attempts: {last}")


def remux_pyav(video_path: Path, audio_path: Path, out_mp4: Path) -> None:
    """Lossless stream-copy remux of video.m4s + audio.m4s -> .mp4 using PyAV."""
    import av

    in_v = av.open(str(video_path))
    in_a = av.open(str(audio_path))
    out = av.open(str(out_mp4), mode="w", options={"movflags": "faststart"})

    v_in = in_v.streams.video[0]
    a_in = in_a.streams.audio[0]
    if hasattr(out, "add_stream_from_template"):
        v_out = out.add_stream_from_template(v_in)
        a_out = out.add_stream_from_template(a_in)
    else:
        v_out = out.add_stream(template=v_in)
        a_out = out.add_stream(template=a_in)

    for pkt in in_v.demux(v_in):
        if pkt.dts is None:
            continue
        pkt.stream = v_out
        out.mux(pkt)

    for pkt in in_a.demux(a_in):
        if pkt.dts is None:
            continue
        pkt.stream = a_out
        out.mux(pkt)

    out.close()
    in_v.close()
    in_a.close()


def write_srt(segments: list[dict], out: Path) -> int:
    def stamp(sec: float) -> str:
        ms = int(round(sec * 1000))
        h, ms = divmod(ms, 3600000)
        m, ms = divmod(ms, 60000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

    lines = []
    for i, seg in enumerate(segments, 1):
        lines += [str(i), f"{stamp(seg['from'])} --> {stamp(seg['to'])}", seg["content"].strip(), ""]
    out.write_text("\n".join(lines), encoding="utf-8")
    return len(segments)


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)

    p1 = sub.add_parser("info")
    p1.add_argument("source")

    p2 = sub.add_parser("media")
    p2.add_argument("source")
    p2.add_argument("--page", type=int, default=1)
    p2.add_argument("--out-dir", required=True)
    p2.add_argument("--skip-existing", action="store_true")

    p3 = sub.add_parser("subs")
    p3.add_argument("source")
    p3.add_argument("--page", type=int, default=1)
    p3.add_argument("--out", required=True)

    args = ap.parse_args()
    bvid = bvid_of(args.source)
    cli = BiliClient()
    meta = cli.view(bvid)

    if args.cmd == "info":
        print(json.dumps(meta, ensure_ascii=False, indent=2))
        return 0

    page_obj = next((p for p in meta["pages"] if p["page"] == args.page), None)
    if not page_obj:
        raise SystemExit(f"page {args.page} not found (total {len(meta['pages'])})")

    if args.cmd == "subs":
        tracks = cli.page_subtitles(bvid, page_obj["cid"])
        if not tracks:
            Path(args.out).write_text("", encoding="utf-8")
            print(json.dumps({"cues": 0}, ensure_ascii=False))
            return 0
        body = cli._get(tracks[0]["url"], referer=cli.referer)
        segs = body.get("body", []) if isinstance(body, dict) else body
        n = write_srt(segs, Path(args.out))
        print(json.dumps({"out": args.out, "cues": n, "lang": tracks[0]["lang"]}, ensure_ascii=False))
        return 0

    if args.cmd == "media":
        out_dir = Path(args.out_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
        safe_part = re.sub(r"[^\w\u4e00-\u9fff.-]+", "_", page_obj["part"])[:64]
        final_mp4 = out_dir / f"P{args.page:02d}_{safe_part}.mp4"

        if args.skip_existing and final_mp4.exists() and final_mp4.stat().st_size > 100000:
            print(f"[bili_fetch] reusing existing {final_mp4.name}", file=sys.stderr)
            print(json.dumps({
                "mp4": str(final_mp4),
                "page": args.page,
                "part": page_obj["part"],
                "title": meta["title"],
                "duration": page_obj["duration"],
                "width": 0,
                "height": 0,
                "reused": True,
                "url": f"https://www.bilibili.com/video/{bvid}/?p={args.page}"
            }, ensure_ascii=False))
            return 0

        streams = cli.page_streams(bvid, page_obj["cid"])
        if not streams["video"] or not streams["audio"]:
            raise SystemExit("no video/audio streams returned")
        vpath = out_dir / f"p{args.page:02d}_video.m4s"
        apath = out_dir / f"p{args.page:02d}_audio.m4s"

        print(f"[bili_fetch] P{args.page:02d} {page_obj['part']} ({streams['video']['width']}x{streams['video']['height']})", file=sys.stderr)
        cli.download(streams["video"]["url"], vpath)
        cli.download(streams["audio"]["url"], apath)
        print(f"[bili_fetch] remuxing via PyAV -> {final_mp4.name}", file=sys.stderr)
        remux_pyav(vpath, apath, final_mp4)
        # Clean up raw m4s streams once mp4 exists
        if final_mp4.exists() and final_mp4.stat().st_size > 10000:
            vpath.unlink(missing_ok=True)
            apath.unlink(missing_ok=True)
        print(json.dumps({
            "mp4": str(final_mp4),
            "page": args.page,
            "part": page_obj["part"],
            "title": meta["title"],
            "duration": page_obj["duration"],
            "width": streams["video"]["width"],
            "height": streams["video"]["height"],
            "url": f"https://www.bilibili.com/video/{bvid}/?p={args.page}"
        }, ensure_ascii=False))
        return 0

    return 0


if __name__ == "__main__":
    sys.exit(main())
