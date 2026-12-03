#!/usr/bin/env python3
"""Atomic Concept Card builder for Study Workbench study-vault/02_Concepts/.

Modernizes the legacy knowledge-pipeline/cards_to_obsidian.py converter so both:
1) Legacy multi-card `.cards.md` documents (ID / 【类型】 / 【详细解释】 / 【核心一句话】)
2) Structured JSON concept definitions returned by Cloud AI

compile cleanly into single-concept Obsidian files in `02_Concepts/`, preserving any
existing user manual notes under `## 📝 我的笔记与反例`, plus updating `02_Concepts/00_概念索引.md`.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent.parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from paths import VAULT_ROOT, ensure_utf8_stdio


def parse_legacy_cards_md(text: str) -> list[dict[str, Any]]:
    """Parse legacy `# Title` + `**ID**: \`slug\`` multi-card markdown files."""
    blocks = re.split(r"\n(?=# )", text)
    cards: list[dict[str, Any]] = []
    for raw in blocks:
        b = raw.strip()
        if not b.startswith("# "):
            continue
        lines = b.split("\n")
        title = lines[0][2:].strip()
        body = re.sub(r"\n\s*---+\s*(?=\n|\Z)", "\n", "\n".join(lines[1:]))

        cid_m = re.search(r"\*\*ID\*\*[：:]\s*`([^`]+)`", body)
        if not cid_m:
            continue
        ctype_m = re.search(r"\*\*【类型】\*\*[：:]\s*(.+)", body)
        detail_m = re.search(r"【详细解释】\s*\n(.*?)(?=\n【)", body, re.S)
        oneline_m = re.search(r"【核心一句话】\s*(.*?)(?=\n【|\Z)", body, re.S)
        points_m = re.search(r"【关键要点】\s*\n(.*?)(?=\n【|\Z)", body, re.S)
        errors_m = re.search(r"【易错点】\s*\n(.*?)(?=\n【|\Z)", body, re.S)
        links_m = re.search(r"【关联知识点】\s*(.*?)(?=\n【|\Z)", body, re.S)
        source_m = re.search(r"【来源】\s*(.*?)(?=\n【|\Z)", body, re.S)
        terms_m = re.search(r"【检索词】\s*(.*?)(?=\n【|\Z)", body, re.S)

        detail_raw = detail_m.group(1).strip() if detail_m else ""
        pro_m = re.search(r"专业[：:]\s*(.*?)(?=通俗[：:]|\Z)", detail_raw, re.S)
        pop_m = re.search(r"通俗[：:]\s*(.*)", detail_raw, re.S)
        pro = pro_m.group(1).strip() if pro_m else detail_raw
        pop = pop_m.group(1).strip() if pop_m else ""

        links_raw = links_m.group(1).strip() if links_m else ""
        linked_ids = re.findall(r"`([a-z0-9-]+)`", links_raw)

        cards.append({
            "id": cid_m.group(1).strip(),
            "title": title,
            "types": [t.strip() for t in re.split(r"[、,，]", ctype_m.group(1)) if t.strip()] if ctype_m else [],
            "pro": pro,
            "pop": pop,
            "oneline": oneline_m.group(1).strip() if oneline_m else "",
            "points": [ln.lstrip("·- ").strip() for ln in (points_m.group(1).splitlines() if points_m else []) if ln.strip()],
            "errors": [ln.lstrip("·- ").strip() for ln in (errors_m.group(1).splitlines() if errors_m else []) if ln.strip()],
            "related": linked_ids,
            "source": source_m.group(1).strip() if source_m else "",
            "keywords": [x.strip() for x in re.split(r"[,，]", terms_m.group(1)) if x.strip()] if terms_m else [],
        })
    return cards


def safe_filename(name: str) -> str:
    return re.sub(r'[<>:"/\\|?*]', "_", name).strip()


def derive_aliases(title: str) -> list[str]:
    aliases: list[str] = []
    cn_m = re.match(r"^([\u4e00-\u9fff /（）\-、：]+)", title)
    if cn_m:
        cn = cn_m.group(1).strip()
        if cn and cn != title:
            aliases.append(cn)
    en = " ".join(p for p in title.split() if not re.search(r"[\u4e00-\u9fff]", p))
    if en and en != title:
        aliases.append(en)
    return aliases


def render_concept_md(
    card: dict[str, Any],
    id_to_filename: dict[str, str],
    domain: str = "研究与学科核心",
    source_course: str = "",
    existing_notes: str = "",
) -> str:
    cid = card["id"]
    title = card["title"]
    aliases = card.get("aliases") or derive_aliases(title)
    keywords = card.get("keywords") or []
    types = card.get("types") or []

    fm = [
        "---",
        "type: concept",
        f"concept_id: {cid}",
        f'title: "{title.replace(chr(34), chr(92) + chr(34))}"',
        f"domain: {domain}",
    ]
    if source_course:
        fm.append(f"source_course: {source_course}")
    if types:
        fm.append("kind_tags:")
        fm.extend(f"  - {t}" for t in types)
    if aliases:
        fm.append("aliases:")
        fm.extend(f"  - {a}" for a in aliases)
    if keywords:
        fm.append("keywords: [" + ", ".join(keywords) + "]")
    fm.extend(["cssclasses:", "  - study-reading", "tags:", "  - study/concept", "---", ""])

    lines = fm + [
        f"# {title}",
        "",
        f"> 返回 [[00_概念索引|概念索引]] ｜ ID：`{cid}`",
        "",
    ]
    if card.get("oneline"):
        lines.extend([
            "> [!abstract] 一句话抓核心",
            f"> {card['oneline']}",
            "",
        ])

    lines.append("## 🔬 人话与专业双栏理解")
    lines.append("")
    if card.get("pop"):
        lines.append(f"- **大白话直觉**：{card['pop']}")
    if card.get("pro"):
        lines.append(f"- **严谨学术表述**：{card['pro']}")
    lines.append("")

    if card.get("points"):
        lines.append("## 🧩 关键边界")
        lines.append("")
        lines.extend(f"- {p}" for p in card["points"])
        lines.append("")

    if card.get("errors"):
        lines.append("> [!warning] 极易混淆 / 踩坑")
        for e in card["errors"]:
            lines.append(f"> - {e}")
        lines.append("")

    rel_links = []
    for rid in card.get("related") or []:
        target = id_to_filename.get(rid)
        if target:
            rel_links.append(f"- [[{target}]]")
        else:
            rel_links.append(f"- `{rid}`")
    if rel_links:
        lines.extend(["## 🔗 关联概念", "", *rel_links, ""])

    if card.get("source"):
        lines.append(f"> **出处锚点**：{card['source']}")
        lines.append("")

    lines.append("---")
    lines.append("")
    lines.append("## 📝 我的笔记与反例")
    lines.append("")
    if existing_notes.strip():
        lines.append(existing_notes.strip())
    else:
        lines.append("- 我自己的直觉比喻或易混场景：")
    lines.append("")
    return "\n".join(lines)


def _extract_existing_user_notes(path: Path) -> str:
    if not path.exists():
        return ""
    raw = path.read_text(encoding="utf-8", errors="replace")
    marker = "## 📝 我的笔记与反例"
    idx = raw.find(marker)
    if idx == -1:
        return ""
    tail = raw[idx + len(marker) :].strip()
    if tail == "- 我自己的直觉比喻或易混场景：":
        return ""
    return tail


def rebuild_concepts_index(concepts_dir: Path) -> Path:
    concepts_dir.mkdir(parents=True, exist_ok=True)
    rows: list[tuple[str, str, str, str]] = []
    for fp in sorted(concepts_dir.glob("*.md")):
        if fp.name == "00_概念索引.md":
            continue
        raw = fp.read_text(encoding="utf-8", errors="replace")
        cid = (re.search(r"^concept_id:\s*(.+)$", raw, re.M) or [None, fp.stem])[1].strip()
        title = (re.search(r'^title:\s*"?(.+?)"?$', raw, re.M) or [None, fp.stem])[1].strip()
        domain = (re.search(r"^domain:\s*(.+)$", raw, re.M) or [None, "通用"])[1].strip()
        one = (re.search(r"> \[!abstract\] 一句话抓核心\s*\n>\s*(.+)", raw) or [None, ""])[1].strip()
        rows.append((fp.stem, cid, title, f"{domain}｜{one}" if one else domain))

    idx_lines = [
        "---",
        "type: concept-index",
        "cssclasses:",
        "  - study-reading",
        "tags:",
        "  - study/concept",
        "---",
        "",
        "# 🧠 跨课原子概念库（`02_Concepts`）",
        "",
        "> 返回 [[00_Dashboard/学习总览|学习总览]] ｜ 仅收录跨 ≥ 2 课反复出现或高频卡壳的核心概念，拒绝为看懂的 80% 刷卡堆积债务。",
        "",
        "| 概念卡片 | 一句话直觉与领域 | ID |",
        "|---|---|---|",
    ]
    for stem, cid, title, summary in rows:
        idx_lines.append(f"| [[{stem}\\|{title}]] | {summary} | `{cid}` |")
    idx_lines.append("")

    idx_path = concepts_dir / "00_概念索引.md"
    idx_path.write_text("\n".join(idx_lines), encoding="utf-8")
    return idx_path


def write_concepts_to_vault(
    cards: list[dict[str, Any]],
    concepts_dir: Path,
    domain: str = "核心学科",
    source_course: str = "",
) -> list[Path]:
    concepts_dir.mkdir(parents=True, exist_ok=True)
    id_to_file = {c["id"]: safe_filename(c["id"]) for c in cards}
    written: list[Path] = []
    for c in cards:
        fname = f"{id_to_file[c['id']]}.md"
        out_path = concepts_dir / fname
        notes = _extract_existing_user_notes(out_path)
        content = render_concept_md(
            c,
            id_to_filename=id_to_file,
            domain=domain,
            source_course=source_course,
            existing_notes=notes,
        )
        out_path.write_text(content, encoding="utf-8")
        written.append(out_path)
    rebuild_concepts_index(concepts_dir)
    return written


def main() -> int:
    ensure_utf8_stdio()
    ap = argparse.ArgumentParser(description="Convert legacy .cards.md or JSON cards into study-vault/02_Concepts/")
    ap.add_argument("input", help="Input .cards.md or .json path")
    ap.add_argument("--concepts-dir", default=str(VAULT_ROOT / "02_Concepts"), help="Target 02_Concepts dir")
    ap.add_argument("--domain", default="认知与生命科学", help="Concept domain label")
    ap.add_argument("--course", default="", help="Optional source_course id")
    ap.add_argument("--ids", default="", help="Comma-separated subset of concept IDs to import")
    args = ap.parse_args()

    inp = Path(args.input)
    raw = inp.read_text(encoding="utf-8-sig")
    if inp.suffix.lower() == ".json":
        cards = json.loads(raw)
    else:
        cards = parse_legacy_cards_md(raw)

    if args.ids:
        wanted = {x.strip() for x in args.ids.split(",") if x.strip()}
        cards = [c for c in cards if c["id"] in wanted]

    written = write_concepts_to_vault(
        cards,
        concepts_dir=Path(args.concepts_dir),
        domain=args.domain,
        source_course=args.course,
    )
    print(f"Wrote {len(written)} concept card(s) to {args.concepts_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
