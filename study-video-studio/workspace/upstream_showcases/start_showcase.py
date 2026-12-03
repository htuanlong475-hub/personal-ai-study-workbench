#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Localhost screening room server for authentic upstream animation showcases.

Serves `d:/agent/study-video-studio/workspace/upstream_showcases/` with:
- Threaded HTTP/1.1 handling (`http.server.ThreadingHTTPServer`)
- Proper MIME types (.mp4, .gif, .svg, .js, .mjs, .css, .woff2, .json, ...)
- HTTP Byte-Range (`Accept-Ranges: bytes`, 206 Partial Content) for smooth `<video>` seeking
- `--port` and `--no-open` flags for headless testing
"""

import argparse
import functools
import http.server
import mimetypes
import os
import posixpath
import re
import shutil
import sys
import threading
import urllib.parse
import webbrowser
from pathlib import Path
from typing import Optional, Tuple

ROOT_DIR = Path(__file__).resolve().parent
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765
CHUNK_SIZE = 64 * 1024

MIME_OVERRIDES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".gif": "image/gif",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".md": "text/markdown; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
}

for ext, mime in MIME_OVERRIDES.items():
    mimetypes.add_type(mime.split(";")[0], ext)

RANGE_RE = re.compile(r"^bytes=(\d*)-(\d*)$")


def parse_byte_range(header_val: str, file_size: int) -> Optional[Tuple[int, int]]:
    """Parse a single HTTP Range header like 'bytes=0-1023', 'bytes=500-', or 'bytes=-500'.

    Returns (start, end) inclusive, or None if invalid / unsupported multi-range.
    """
    if not header_val:
        return None
    header_val = header_val.strip()
    if "," in header_val:
        # Multi-range not needed for media seeking; fallback cleanly to first or None
        first = header_val.split(",", 1)[0].strip()
        header_val = first
    match = RANGE_RE.match(header_val)
    if not match:
        return None
    start_str, end_str = match.group(1), match.group(2)
    if start_str == "" and end_str == "":
        return None
    if file_size <= 0:
        return None

    if start_str == "":
        # Suffix byte range: bytes=-N
        suffix = int(end_str)
        if suffix <= 0:
            return None
        start = max(0, file_size - suffix)
        end = file_size - 1
        return (start, end)

    start = int(start_str)
    end = int(end_str) if end_str != "" else file_size - 1
    if start >= file_size or start < 0:
        return None
    if end >= file_size:
        end = file_size - 1
    if end < start:
        return None
    return (start, end)


class ScreeningRoomHandler(http.server.SimpleHTTPRequestHandler):
    """Static file handler with explicit MIME types and HTTP Byte-Range support."""

    protocol_version = "HTTP/1.1"

    def end_headers(self) -> None:
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def guess_type(self, path: str) -> str:
        _, ext = os.path.splitext(path)
        ext_lower = ext.lower()
        if ext_lower in MIME_OVERRIDES:
            return MIME_OVERRIDES[ext_lower]
        guessed, _ = mimetypes.guess_type(path)
        return guessed or "application/octet-stream"

    def translate_path(self, path: str) -> str:
        """Resolve URL path safely inside self.directory."""
        parsed = urllib.parse.urlsplit(path).path
        parsed = posixpath.normpath(urllib.parse.unquote(parsed))
        parts = [p for p in parsed.split("/") if p and p not in (".", "..")]
        target = Path(self.directory).resolve()
        for part in parts:
            target = target / part
        resolved = target.resolve()
        root = Path(self.directory).resolve()
        try:
            resolved.relative_to(root)
        except ValueError:
            return str(root)
        return str(resolved)

    def _serve_file(self, send_body: bool) -> None:
        url_path = urllib.parse.urlsplit(self.path).path
        path = self.translate_path(self.path)
        if url_path == "/favicon.ico" and not os.path.isfile(path):
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if os.path.isdir(path):
            url_parts = urllib.parse.urlsplit(self.path)
            if not url_parts.path.endswith("/"):
                self.send_response(301)
                new_url = urllib.parse.urlunsplit(
                    (url_parts.scheme, url_parts.netloc, url_parts.path + "/", url_parts.query, "")
                )
                self.send_header("Location", new_url)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            for index_name in ("index.html", "index.htm"):
                candidate = os.path.join(path, index_name)
                if os.path.isfile(candidate):
                    path = candidate
                    break
            else:
                res = self.list_directory(path)
                if res is not None:
                    try:
                        if send_body:
                            shutil.copyfileobj(res, self.wfile)
                    finally:
                        res.close()
                return

        if not os.path.isfile(path):
            self.send_error(404, "File not found")
            return

        try:
            stat = os.stat(path)
        except OSError:
            self.send_error(404, "File not found")
            return

        file_size = stat.st_size
        ctype = self.guess_type(path)
        range_header = self.headers.get("Range")

        start = 0
        end = file_size - 1
        status = 200

        if range_header:
            parsed_range = parse_byte_range(range_header, file_size)
            if parsed_range is None:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            start, end = parsed_range
            status = 206

        content_length = max(0, end - start + 1) if file_size > 0 else 0

        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(content_length))
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        if ctype.startswith("text/html") or ctype.startswith("application/json"):
            self.send_header("Cache-Control", "no-cache")
        self.end_headers()

        if not send_body or content_length == 0:
            return

        try:
            with open(path, "rb") as f:
                f.seek(start)
                remaining = content_length
                while remaining > 0:
                    chunk = f.read(min(CHUNK_SIZE, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # Normal when browser cancels mid-stream during <video> seek
            pass

    def do_GET(self) -> None:
        self._serve_file(send_body=True)

    def do_HEAD(self) -> None:
        self._serve_file(send_body=False)

    def log_message(self, format: str, *args) -> None:
        # Keep console output concise and clean
        if args and len(args) >= 2 and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Serve the Upstream Screening Room (原厂真片放映厅) over localhost."
    )
    parser.add_argument(
        "--port",
        type=int,
        default=DEFAULT_PORT,
        help=f"Port to listen on (default: {DEFAULT_PORT})",
    )
    parser.add_argument(
        "--no-open",
        action="store_true",
        help="Do not automatically open the browser",
    )
    args = parser.parse_args(argv)

    handler_cls = functools.partial(ScreeningRoomHandler, directory=str(ROOT_DIR))
    server = ReusableThreadingHTTPServer((DEFAULT_HOST, args.port), handler_cls)
    actual_port = server.server_address[1]
    url = f"http://{DEFAULT_HOST}:{actual_port}/"

    print(f"[Screening Room] Serving: {ROOT_DIR}")
    print(f"[Screening Room] URL:     {url}")
    print("[Screening Room] Press Ctrl+C to stop.")
    sys.stdout.flush()

    if not args.no_open:
        timer = threading.Timer(0.35, lambda: webbrowser.open(url))
        timer.daemon = True
        timer.start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[Screening Room] Shutting down...")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
