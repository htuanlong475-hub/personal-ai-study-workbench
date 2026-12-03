#!/usr/bin/env python3
"""Unified document extractor for PDF, PPTX, DOCX, EPUB, and Markdown/Text.

Features:
- Automatic encoding detection for TXT/MD (UTF-8 / BOM / GB18030 fallback).
- DOCX extraction preserving heading levels and Markdown tables.
- PPTX extraction preserving nested group shapes, tables, chart series, and notes.
- EPUB extraction with zero-dependency zipfile + spine XHTML fallback.
- PDF extraction with scanned-PDF detection, sibling OCR venv delegation, or
  key-page PNG rendering for Cloud AI multimodal vision.
"""
from __future__ import annotations

import html
import json
import re
import subprocess
import sys
import urllib.parse
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent.parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from paths import find_python_for_module


def _read_text_smart(path: Path) -> str:
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "utf-8", "gb18030", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def extract_plain_text(path: Path) -> dict[str, Any]:
    text = _read_text_smart(path).strip()
    return {
        "kind": "text",
        "title": path.stem,
        "char_count": len(text),
        "sections": [{"label": "全文", "text": text}],
        "markdown": text,
        "needs_ocr": False,
        "frame_paths": [],
    }


def extract_docx(path: Path) -> dict[str, Any]:
    from docx import Document

    doc = Document(str(path))
    parts: list[str] = []

    def emit_table(tbl) -> str:
        rows = []
        for r_idx, row in enumerate(tbl.rows):
            cells = [c.text.strip().replace("\n", " ").replace("|", "\\|") for c in row.cells]
            rows.append("| " + " | ".join(cells) + " |")
            if r_idx == 0:
                rows.append("| " + " | ".join("---" for _ in cells) + " |")
        return "\n".join(rows)

    # Walk body blocks in true document order (paragraphs + tables)
    from docx.oxml.text.paragraph import CT_P
    from docx.oxml.table import CT_Tbl
    from docx.text.paragraph import Paragraph
    from docx.table import Table

    for child in doc.element.body.iterchildren():
        if isinstance(child, CT_P):
            p = Paragraph(child, doc)
            txt = p.text.strip()
            if not txt:
                continue
            style_name = (p.style.name or "").lower() if p.style else ""
            if "heading 1" in style_name or style_name == "title":
                parts.append(f"# {txt}")
            elif "heading 2" in style_name:
                parts.append(f"## {txt}")
            elif "heading 3" in style_name:
                parts.append(f"### {txt}")
            elif "heading 4" in style_name:
                parts.append(f"#### {txt}")
            else:
                parts.append(txt)
        elif isinstance(child, CT_Tbl):
            tbl = Table(child, doc)
            parts.append(emit_table(tbl))

    md = "\n\n".join(parts).strip()
    return {
        "kind": "docx",
        "title": path.stem,
        "char_count": len(md),
        "sections": [{"label": "DOCX 正文", "text": md}],
        "markdown": md,
        "needs_ocr": False,
        "frame_paths": [],
    }


def extract_pptx(path: Path) -> dict[str, Any]:
    from pptx import Presentation

    prs = Presentation(str(path))
    slides_out: list[dict[str, str]] = []
    md_blocks: list[str] = []

    def walk_shapes(shapes, parts: list[str]) -> None:
        for sh in shapes:
            if getattr(sh, "shape_type", None) == 6 and hasattr(sh, "shapes"):
                walk_shapes(sh.shapes, parts)
                continue
            if getattr(sh, "has_text_frame", False) and sh.has_text_frame:
                t = "\n".join(p.text.strip() for p in sh.text_frame.paragraphs if p.text.strip())
                if t:
                    parts.append(t)
            if getattr(sh, "has_table", False) and sh.has_table:
                rows = []
                for r_idx, row in enumerate(sh.table.rows):
                    cells = [c.text.strip().replace("\n", " ").replace("|", "\\|") for c in row.cells]
                    rows.append("| " + " | ".join(cells) + " |")
                    if r_idx == 0:
                        rows.append("| " + " | ".join("---" for _ in cells) + " |")
                parts.append("\n".join(rows))
            if getattr(sh, "has_chart", False) and sh.has_chart:
                try:
                    ch = sh.chart
                    parts.append(f"[图表] {ch.chart_type}")
                    for pl in ch.plots:
                        cats = list(pl.categories)
                        for s in pl.series:
                            vals = ", ".join(f"{c}={v}" for c, v in zip(cats, s.values))
                            parts.append(f"- {s.name}: {vals}")
                except Exception:
                    parts.append("[图表-未能解析数据]")

    for i, slide in enumerate(prs.slides, 1):
        parts: list[str] = []
        walk_shapes(slide.shapes, parts)
        try:
            if slide.has_notes_slide and slide.notes_slide.notes_text_frame.text.strip():
                parts.append(f"> [演讲者备注] {slide.notes_slide.notes_text_frame.text.strip()}")
        except Exception:
            pass
        text = "\n\n".join(parts).strip()
        slides_out.append({"label": f"Slide {i}", "text": text})
        md_blocks.append(f"## Slide {i}\n\n{text or '（纯图片/空白页）'}")

    md = "\n\n---\n\n".join(md_blocks)
    return {
        "kind": "pptx",
        "title": path.stem,
        "page_count": len(slides_out),
        "char_count": len(md),
        "sections": slides_out,
        "markdown": md,
        "needs_ocr": False,
        "frame_paths": [],
    }


def _html_fragment_to_text(raw_html: str) -> str:
    """Clean HTML/XHTML chapter markup into readable plain text/markdown."""
    try:
        from lxml import html as lxml_html
        doc = lxml_html.fromstring(raw_html)
        for bad in doc.xpath("//script|//style|//nav"):
            bad.drop_tree()
        lines: list[str] = []
        for el in doc.xpath("//h1|//h2|//h3|//h4|//p|//li|//blockquote|//pre"):
            tag = (el.tag or "").lower()
            txt = " ".join((el.text_content() or "").split())
            if not txt:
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
                lines.append(f"```\n{(el.text_content() or '').strip()}\n```")
            else:
                lines.append(txt)
        if lines:
            return "\n\n".join(lines)
    except Exception:
        pass
    cleaned = re.sub(r"(?is)<(script|style).*?>.*?</\1>", "", raw_html)
    cleaned = re.sub(r"(?i)<(br|p|div|h[1-6]|li)\b[^>]*>", "\n", cleaned)
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    cleaned = html.unescape(cleaned)
    return "\n".join(ln.strip() for ln in cleaned.splitlines() if ln.strip())


def extract_epub(path: Path) -> dict[str, Any]:
    """Extract chapters in spine order via stdlib zipfile + XML/HTML."""
    chapters: list[dict[str, str]] = []
    book_title = path.stem
    with zipfile.ZipFile(path, "r") as zf:
        names = set(zf.namelist())
        spine_files: list[str] = []
        if "META-INF/container.xml" in names:
            try:
                c_xml = ET.fromstring(zf.read("META-INF/container.xml"))
                rf = c_xml.find(".//{*}rootfile")
                opf_path = rf.attrib.get("full-path", "") if rf is not None else ""
                if opf_path and opf_path in names:
                    opf_dir = str(Path(opf_path).parent).replace("\\", "/")
                    if opf_dir == ".":
                        opf_dir = ""
                    opf_xml = ET.fromstring(zf.read(opf_path))
                    t_el = opf_xml.find(".//{*}title")
                    if t_el is not None and (t_el.text or "").strip():
                        book_title = t_el.text.strip()
                    manifest = {}
                    for item in opf_xml.findall(".//{*}manifest/{*}item"):
                        iid = item.attrib.get("id")
                        href = urllib.parse.unquote(item.attrib.get("href", ""))
                        if iid and href:
                            full = f"{opf_dir}/{href}".lstrip("/")
                            manifest[iid] = full
                    for iref in opf_xml.findall(".//{*}spine/{*}itemref"):
                        idref = iref.attrib.get("idref")
                        if idref in manifest and manifest[idref] in names:
                            spine_files.append(manifest[idref])
            except Exception:
                spine_files = []

        if not spine_files:
            spine_files = sorted(n for n in names if n.lower().endswith((".xhtml", ".html", ".htm")))

        for idx, sf in enumerate(spine_files, 1):
            raw = zf.read(sf).decode("utf-8", errors="replace")
            txt = _html_fragment_to_text(raw).strip()
            if len(txt) < 30:
                continue
            chapters.append({"label": f"Section {idx} ({Path(sf).name})", "text": txt})

    md = "\n\n---\n\n".join(f"## {c['label']}\n\n{c['text']}" for c in chapters)
    return {
        "kind": "epub",
        "title": book_title,
        "page_count": len(chapters),
        "char_count": len(md),
        "sections": chapters,
        "markdown": md,
        "needs_ocr": False,
        "frame_paths": [],
    }


def _pdf_extract_inline(
    path: Path,
    frames_dir: Path | None,
    use_ocr: bool,
    max_scan_pages: int,
) -> dict[str, Any]:
    import pymupdf

    doc = pymupdf.open(str(path))
    n = len(doc)
    pages: list[dict[str, Any]] = []
    total_chars = 0
    for i, page in enumerate(doc, 1):
        txt = (page.get_text("text") or "").strip()
        total_chars += len(txt)
        pages.append({"label": f"Page {i}", "text": txt, "page": i})

    avg_chars = total_chars // max(n, 1)
    is_scanned = n > 0 and avg_chars < 80
    frame_paths: list[str] = []
    ocr_engine = None

    if is_scanned and use_ocr:
        try:
            from marker.converters.pdf import PdfConverter
            from marker.models import create_model_dict
            from marker.output import text_from_rendered

            converter = PdfConverter(artifact_dict=create_model_dict())
            rendered = converter(str(path))
            ocr_text, _, _ = text_from_rendered(rendered)
            ocr_engine = "marker"
            doc.close()
            return {
                "kind": "pdf",
                "title": path.stem,
                "page_count": n,
                "char_count": len(ocr_text),
                "avg_chars_per_page": avg_chars,
                "needs_ocr": True,
                "ocr_applied": ocr_engine,
                "sections": [{"label": "Marker OCR 全文", "text": ocr_text}],
                "markdown": ocr_text,
                "frame_paths": [],
            }
        except Exception as exc:
            ocr_engine = f"marker_unavailable: {exc}"

    if is_scanned and frames_dir is not None:
        frames_dir.mkdir(parents=True, exist_ok=True)
        limit = min(n, max_scan_pages)
        for i in range(limit):
            pix = doc[i].get_pixmap(dpi=150)
            out_img = frames_dir / f"page_{i + 1:03d}.png"
            pix.save(str(out_img))
            frame_paths.append(str(out_img))

    doc.close()
    md = "\n\n---\n\n".join(
        f"## Page {p['page']}\n\n{p['text'] or '（扫描页 / 纯图页，文字层为空）'}"
        for p in pages
    )
    return {
        "kind": "pdf",
        "title": path.stem,
        "page_count": n,
        "char_count": total_chars,
        "avg_chars_per_page": avg_chars,
        "needs_ocr": is_scanned,
        "ocr_applied": ocr_engine,
        "sections": [{"label": p["label"], "text": p["text"]} for p in pages],
        "markdown": md,
        "frame_paths": frame_paths,
    }


def extract_pdf(
    path: Path,
    frames_dir: Path | None = None,
    use_ocr: bool = False,
    max_scan_pages: int = 24,
) -> dict[str, Any]:
    """Extract PDF text, delegating to an alternate PyMuPDF/OCR venv if needed."""
    target_mod = "marker" if use_ocr else "pymupdf"
    py_exe = find_python_for_module(target_mod) or find_python_for_module("pymupdf")
    if not py_exe:
        raise RuntimeError(
            "未检测到 PyMuPDF (pymupdf)。请运行 `pip install -r pipeline/requirements.txt`，"
            "或设置环境变量 `STUDY_OCR_PYTHON` 指向包含 pymupdf 的 Python。"
        )
    if Path(py_exe).resolve() == Path(sys.executable).resolve():
        return _pdf_extract_inline(path, frames_dir, use_ocr, max_scan_pages)

    code = (
        "import json, sys; sys.path.insert(0, sys.argv[1]); "
        "from pathlib import Path; from adapters.doc_extract import _pdf_extract_inline; "
        "res = _pdf_extract_inline(Path(sys.argv[2]), Path(sys.argv[3]) if sys.argv[3] else None, "
        "sys.argv[4] == '1', int(sys.argv[5])); "
        "print(json.dumps(res, ensure_ascii=False))"
    )
    env = {"PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1", "HF_ENDPOINT": "https://hf-mirror.com"}
    import os
    proc = subprocess.run(
        [
            py_exe,
            "-c",
            code,
            str(PIPELINE_DIR),
            str(path),
            str(frames_dir) if frames_dir else "",
            "1" if use_ocr else "0",
            str(max_scan_pages),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env={**os.environ, **env},
        timeout=600,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"PDF 提取失败 ({py_exe}): {proc.stderr.strip()}")
    lines = [ln for ln in proc.stdout.splitlines() if ln.strip()]
    return json.loads(lines[-1])


def extract_document(
    path: Path,
    frames_dir: Path | None = None,
    use_ocr: bool = False,
    max_scan_pages: int = 24,
) -> dict[str, Any]:
    """Dispatch document extraction by file extension."""
    ext = path.suffix.lower()
    if ext in (".md", ".txt", ".markdown"):
        return extract_plain_text(path)
    if ext == ".docx":
        return extract_docx(path)
    if ext == ".pptx":
        return extract_pptx(path)
    if ext == ".epub":
        return extract_epub(path)
    if ext == ".pdf":
        return extract_pdf(path, frames_dir=frames_dir, use_ocr=use_ocr, max_scan_pages=max_scan_pages)
    raise ValueError(f"不支持的文档格式: {ext}")
