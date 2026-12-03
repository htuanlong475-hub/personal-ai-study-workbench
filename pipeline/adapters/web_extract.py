#!/usr/bin/env python3
"""Web article / documentation URL to clean Markdown extractor.

Uses trafilatura when installed, falling back cleanly to BeautifulSoup4 or
lxml/stdlib HTML extraction so minimal environments work with zero heavy JS runtimes.
"""
from __future__ import annotations

import html
import re
import urllib.request
from typing import Any

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def _fetch_html(url: str, timeout: int = 25) -> tuple[str, str]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        final_url = resp.geturl()
        raw = resp.read()
        charset = resp.headers.get_content_charset() or "utf-8"
        for enc in (charset, "utf-8", "gb18030", "latin-1"):
            try:
                return final_url, raw.decode(enc)
            except Exception:
                continue
        return final_url, raw.decode("utf-8", errors="replace")


def _extract_with_lxml(raw_html: str) -> tuple[str, str]:
    from lxml import html as lxml_html

    doc = lxml_html.fromstring(raw_html)
    title_el = doc.xpath("//title/text()")
    title = (title_el[0].strip() if title_el else "") or "网页文档"

    for junk in doc.xpath("//script|//style|//noscript|//svg|//header|//footer|//nav|//aside"):
        junk.drop_tree()

    # Prefer semantic article/main root if present
    roots = doc.xpath("//article | //main | //*[@id='content'] | //*[@id='js_content']")
    root = roots[0] if roots else doc

    lines: list[str] = []
    for el in root.xpath(".//h1|.//h2|.//h3|.//h4|.//p|.//li|.//blockquote|.//pre|.//table"):
        tag = (el.tag or "").lower()
        if tag == "table":
            rows_md = []
            for r_i, tr in enumerate(el.xpath(".//tr")):
                cells = [" ".join((c.text_content() or "").split()).replace("|", "\\|") for c in tr.xpath("./th|./td")]
                if not cells:
                    continue
                rows_md.append("| " + " | ".join(cells) + " |")
                if r_i == 0:
                    rows_md.append("| " + " | ".join("---" for _ in cells) + " |")
            if rows_md:
                lines.append("\n".join(rows_md))
            continue

        txt = " ".join((el.text_content() or "").split())
        if not txt or len(txt) < 2:
            continue
        if tag == "h1":
            lines.append(f"# {txt}")
        elif tag == "h2":
            lines.append(f"## {txt}")
        elif tag == "h3":
            lines.append(f"### {txt}")
        elif tag == "h4":
            lines.append(f"#### {txt}")
        elif tag == "li":
            lines.append(f"- {txt}")
        elif tag == "blockquote":
            lines.append(f"> {txt}")
        elif tag == "pre":
            code = (el.text_content() or "").strip()
            if code:
                lines.append(f"```\n{code}\n```")
        else:
            lines.append(txt)

    # Deduplicate consecutive identical lines
    deduped: list[str] = []
    for ln in lines:
        if not deduped or deduped[-1] != ln:
            deduped.append(ln)
    return title, "\n\n".join(deduped)


def extract_web_url(url: str) -> dict[str, Any]:
    final_url, raw_html = _fetch_html(url)
    title = ""
    md = ""
    engine = "lxml"

    try:
        import trafilatura
        res = trafilatura.extract(
            raw_html,
            url=final_url,
            output_format="markdown",
            include_tables=True,
            include_links=True,
        )
        if res and len(res.strip()) > 120:
            md = res.strip()
            engine = "trafilatura"
            meta = trafilatura.extract_metadata(raw_html)
            if meta and getattr(meta, "title", None):
                title = meta.title.strip()
    except Exception:
        pass

    if not md:
        try:
            title, md = _extract_with_lxml(raw_html)
        except Exception:
            cleaned = re.sub(r"(?is)<(script|style).*?>.*?</\1>", "", raw_html)
            cleaned = re.sub(r"<[^>]+>", "\n", cleaned)
            md = "\n".join(ln.strip() for ln in html.unescape(cleaned).splitlines() if ln.strip())
            engine = "regex-fallback"

    blocked_hint = ""
    if len(md) < 200 or re.search(r"verify you are human|captcha|环境异常|请开启\s*JavaScript", md, re.I):
        blocked_hint = (
            "正文提取过少或遇到反爬/JS 渲染拦截。建议在浏览器打开后复制全文存为 .md，"
            "或用本地登录态浏览器导出后再投喂 `pipeline/intake.py`。"
        )

    return {
        "kind": "web",
        "title": title or final_url,
        "source_url": final_url,
        "engine": engine,
        "char_count": len(md),
        "markdown": md,
        "blocked_hint": blocked_hint,
        "frame_paths": [],
    }
