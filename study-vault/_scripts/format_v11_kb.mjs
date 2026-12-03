#!/usr/bin/env node
/**
 * Convert raw V11 00_整章知识库/ (02_概念树.md, 03_概念卡.md, 01_FRA原子清单.md)
 * into Human + AI dual-use Obsidian reading pages:
 *  - cssclasses: [study-reading] (740px comfortable reading width)
 *  - 02_概念树.md: auto-generated Mermaid chapter skeleton + clickable [[EpId]] links
 *  - 03_概念卡.md: Layer 1 (intuition + pitfalls + key bullets) upfront,
 *                  Layer 2 (formal definition, scientific boundary, citations, keywords) cleanly collapsed
 *
 * Usage:
 *   node format_v11_kb.mjs --course bio-ch04 --title "细胞生物学 · Ch04" --v11 "d:\agent\tmp\ch04\_workspace_产物交付区\Ch04"
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

function parseEpisodePlanMap(planPath) {
  // Returns array of { epId, title, concepts: string[] }
  const out = [];
  if (!planPath || !fs.existsSync(planPath)) return out;
  const raw = fs.readFileSync(planPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\|\s*`?([A-Za-z0-9_-]+)`?\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const epId = m[1].trim();
    if (!/^[A-Za-z]+\d+-E\d+$/i.test(epId)) continue;
    const epTitle = m[2].trim();
    const rawConcepts = m[3].trim();
    const concepts = Array.from(rawConcepts.matchAll(/`([^`]+)`/g)).map((x) => x[1].trim());
    out.push({ epId, epTitle, concepts });
  }
  return out;
}

function findMatchingEp(label, epMap) {
  if (!epMap || !epMap.length || !label) return null;
  const clean = (s) => s.replace(/【重点】|【了解】|\s+/g, "").toLowerCase();
  const target = clean(label);
  for (const ep of epMap) {
    for (const c of ep.concepts) {
      const cc = clean(c);
      if (target.includes(cc) || cc.includes(target.slice(0, Math.min(target.length, 6)))) {
        return ep.epId;
      }
    }
  }
  // Secondary match against episode title keywords
  for (const ep of epMap) {
    const t = clean(ep.epTitle);
    const key = target.split(/[：:（(]/)[0];
    if (key.length >= 3 && t.includes(key)) return ep.epId;
  }
  return null;
}

function formatConceptTree(raw, { courseId, courseTitle, epMap }) {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  let heading = courseTitle || courseId;
  const calloutLines = [];
  const bodyLines = [];
  const topNodes = [];

  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line) && !bodyLines.length && !calloutLines.length) {
      heading = line.replace(/^#{1,3}\s+/, "").trim();
      continue;
    }
    if (line.startsWith(">") && !bodyLines.length) {
      const inner = line.replace(/^>\s?/, "").trim();
      if (inner) calloutLines.push(`> ${inner}`);
      continue;
    }
    if (!line.trim() && !bodyLines.length) continue;

    // Detect top-level numbered branch: * **1. ...** — ...
    const topMatch = line.match(/^\*\s+\*\*(\d+)\.\s*([^*]+)\*\*\s*(?:[—\-–]\s*(.*))?$/);
    if (topMatch) {
      topNodes.push({ num: topMatch[1], title: topMatch[2].trim(), desc: (topMatch[3] || "").trim() });
      bodyLines.push(`\n## ${topMatch[1]}. ${topMatch[2].trim()}`);
      if (topMatch[3]) bodyLines.push(`> ${topMatch[3].trim()}\n`);
      continue;
    }

    // Sub-item: attach clickable [[EpId]] if matched
    let enhanced = line.replace(/^  \*/, "-").replace(/^    \*/, "  -");
    const boldMatch = enhanced.match(/\*\*([^*]+)\*\*/);
    if (boldMatch) {
      const epId = findMatchingEp(boldMatch[1], epMap);
      if (epId && !enhanced.includes(`[[${epId}]]`)) {
        enhanced += ` → [[${epId}]]`;
      }
    }
    bodyLines.push(enhanced);
  }

  // Build concise Mermaid chapter skeleton
  const mermaidLines = [];
  if (topNodes.length >= 2) {
    mermaidLines.push("```mermaid");
    mermaidLines.push("flowchart LR");
    const safeRoot = heading.replace(/["()[\]]/g, "");
    mermaidLines.push(`  ROOT["${safeRoot}"]`);
    for (const n of topNodes) {
      const safeTitle = `${n.num}. ${n.title}`.replace(/["()[\]]/g, "");
      mermaidLines.push(`  N${n.num}["${safeTitle}"]`);
      mermaidLines.push(`  ROOT --> N${n.num}`);
    }
    mermaidLines.push("```");
  }

  return [
    "---",
    "type: reference",
    `course: ${courseId}`,
    `title: "${heading.replace(/"/g, '\\"')} · 概念树导航"`,
    "modality: text",
    "cssclasses:",
    "  - study-reading",
    "tags:",
    "  - study/kb",
    `  - course/${courseId}`,
    "---",
    "",
    `# 🗺️ ${heading} · 全章概念树导航`,
    "",
    `> 返回 [[../00_课程总览|课程总览]] ｜ [[03_概念卡|分层概念卡]] ｜ 点击各分支末端的 \`[[集号]]\` 可直接跳进对应视频课`,
    "",
    ...(calloutLines.length
      ? ["> [!abstract] 核心问题与初读主线", ...calloutLines, ""]
      : []),
    ...(mermaidLines.length ? ["## 整章骨架一目了然", "", ...mermaidLines, ""] : []),
    ...bodyLines,
    ""
  ].join("\n");
}

function parseSingleCard(block) {
  const lines = block.replace(/\r\n/g, "\n").split("\n");
  const titleLine = lines[0].replace(/^###\s+/, "").trim();
  const isKey = titleLine.includes("【重点】");
  const cleanTitle = titleLine.replace(/^【(?:重点|了解)】\s*/, "").trim();

  const card = {
    rawTitle: titleLine,
    cleanTitle,
    isKey,
    kind: "",
    formal: "",
    plain: "",
    boundary: "",
    oneLiner: "",
    keyPoints: [],
    pitfalls: [],
    related: "",
    source: "",
    keywords: ""
  };

  let section = null;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line === "---") continue;

    const inlineTag = line.match(/^\*\*【([^】]+)】\*\*\s*(.*)$/);
    if (inlineTag) {
      const tag = inlineTag[1];
      const val = inlineTag[2].trim();
      if (tag === "类型") { card.kind = val; section = null; }
      else if (tag === "核心一句话") { card.oneLiner = val; section = null; }
      else if (tag === "关联知识点") { card.related = val; section = null; }
      else if (tag === "来源") { card.source = val; section = null; }
      else if (tag === "检索词") { card.keywords = val; section = null; }
      else if (tag === "详细解释") { section = "detail"; }
      else if (tag === "关键要点") { section = "points"; }
      else if (tag === "易错点") { section = "pitfalls"; }
      else { section = null; }
      continue;
    }

    if (section === "detail") {
      if (/^[\*\-]\s*\*\*专业\*\*[：:]/.test(line)) {
        card.formal = line.replace(/^[\*\-]\s*\*\*专业\*\*[：:]\s*/, "").trim();
      } else if (/^[\*\-]\s*\*\*通俗\*\*[：:]/.test(line)) {
        const rawPlain = line.replace(/^[\*\-]\s*\*\*通俗\*\*[：:]\s*/, "").trim();
        const bMatch = rawPlain.match(/[（(]科学边界[：:]\s*([\s\S]+?)[）)]$/);
        if (bMatch) {
          card.plain = rawPlain.slice(0, bMatch.index).trim();
          card.boundary = bMatch[1].trim();
        } else {
          card.plain = rawPlain;
        }
      }
    } else if (section === "points") {
      if (/^[\*\-]\s+/.test(line)) card.keyPoints.push(line.replace(/^[\*\-]\s+/, "").trim());
    } else if (section === "pitfalls") {
      if (/^[\*\-]\s+/.test(line)) card.pitfalls.push(line.replace(/^[\*\-]\s+/, "").trim());
    }
  }

  return card;
}

function formatConceptCards(raw, { courseId, courseTitle, epMap }) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const h1Match = normalized.match(/^#\s+(.+)$/m);
  const docTitle = h1Match ? h1Match[1].trim() : `${courseTitle || courseId} · 概念卡`;

  // Split by ### headings
  const parts = normalized.split(/(?=^###\s+)/m).filter((p) => p.trim().startsWith("### "));
  const cards = parts.map(parseSingleCard);

  const keyList = [];
  const infoList = [];
  const renderedCards = [];

  for (const c of cards) {
    const epId = findMatchingEp(c.rawTitle, epMap);
    const badge = c.isKey ? "⭐ 重点" : "📎 了解";
    const headingText = `${c.isKey ? "⭐" : "📎"} ${c.cleanTitle}`;
    const navEntry = `- [[#${headingText}|${c.cleanTitle}]]${epId ? ` · [[${epId}]]` : ""}`;
    if (c.isKey) keyList.push(navEntry);
    else infoList.push(navEntry);

    const out = [];
    out.push(`## ${headingText}`);
    out.push("");
    const metaParts = [`\`${badge}\``];
    if (c.kind) metaParts.push(`类型：${c.kind}`);
    if (epId) metaParts.push(`对应视频：[[${epId}]]`);
    out.push(`> ${metaParts.join(" ｜ ")}`);
    out.push("");

    // Layer 1: Intuition upfront
    if (c.oneLiner || c.plain) {
      out.push("> [!tip] 一句话直觉");
      if (c.oneLiner) out.push(`> **${c.oneLiner}**`);
      if (c.plain) out.push(`> ${c.plain}`);
      out.push("");
    }

    // Layer 1: Pitfalls highlighted
    if (c.pitfalls.length) {
      out.push("> [!warning] 必防易错点");
      for (const p of c.pitfalls) out.push(`> - ${p}`);
      out.push("");
    }

    // Layer 1: Key bullet points
    if (c.keyPoints.length) {
      out.push("**核心要点**");
      for (const pt of c.keyPoints) out.push(`- ${pt}`);
      out.push("");
    }

    // Layer 2: Collapsed formal definition & scientific boundary
    if (c.formal || c.boundary) {
      out.push("> [!info]- 专业定义与科学边界（点击展开）");
      if (c.formal) out.push(`> **专业定义**：${c.formal}`);
      if (c.boundary) out.push(`> **科学边界**：${c.boundary}`);
      out.push("");
    }

    // Layer 2: Collapsed citations, relations & search keywords
    if (c.related || c.source || c.keywords) {
      out.push("> [!note]- 关联、出处与检索词（点击展开）");
      if (c.related) out.push(`> - **关联知识点**：${c.related}`);
      if (c.source) out.push(`> - **底本来源**：${c.source}`);
      if (c.keywords) out.push(`> - **检索词**：${c.keywords}`);
      out.push("");
    }

    out.push("---");
    out.push("");
    renderedCards.push(out.join("\n"));
  }

  return [
    "---",
    "type: reference",
    `course: ${courseId}`,
    `title: "${docTitle.replace(/"/g, '\\"')}（阅读分层版）"`,
    "modality: text",
    "cssclasses:",
    "  - study-reading",
    "tags:",
    "  - study/kb",
    `  - course/${courseId}`,
    "---",
    "",
    `# 🧩 ${docTitle}`,
    "",
    `> 返回 [[../00_课程总览|课程总览]] ｜ [[02_概念树|全章概念树导航]] ｜ 共 **${cards.length}** 张卡（⭐ 重点 ${keyList.length} 张 · 📎 了解 ${infoList.length} 张）`,
    "> 阅读方式：每张卡第一眼只看「一句话直觉 + 易错点 + 核心要点」；专业长定义与底本出处默认折叠，划选任意句子可直接浮出 `💬 问 AI`。",
    "",
    "> [!abstract]- 全章卡片速览索引（点击展开跳转）",
    "> **⭐ 重点必吃**",
    ...keyList.map((l) => `> ${l}`),
    ">",
    "> **📎 了解备查**",
    ...infoList.map((l) => `> ${l}`),
    "",
    "---",
    "",
    ...renderedCards
  ].join("\n");
}

function wrapSimpleReadingDoc(raw, { courseId, title }) {
  const stripped = raw.replace(/^---[\s\S]*?---\r?\n/, "");
  return [
    "---",
    "type: reference",
    `course: ${courseId}`,
    `title: "${title.replace(/"/g, '\\"')}"`,
    "modality: text",
    "cssclasses:",
    "  - study-reading",
    "tags:",
    "  - study/kb",
    `  - course/${courseId}`,
    "---",
    "",
    stripped
  ].join("\n");
}

export function resolveCardHeadingsByNames(kbDstDir, cardNames) {
  if (!kbDstDir || !Array.isArray(cardNames) || !cardNames.length) return [];
  const cardsPath = path.join(kbDstDir, "03_概念卡.md");
  if (!fs.existsSync(cardsPath)) return [];
  const raw = fs.readFileSync(cardsPath, "utf8");
  const headings = Array.from(raw.matchAll(/^##\s+((?:⭐|📎)\s+.+)$/gm)).map((m) => m[1].trim());
  const clean = (s) => s.replace(/^[⭐📎]\s*|【重点】|【了解】|\s+/g, "").toLowerCase();
  const matched = [];
  for (const name of cardNames) {
    const cc = clean(String(name || ""));
    if (!cc) continue;
    const exact = headings.find((h) => clean(h) === cc || clean(h).startsWith(cc));
    const fuzzy = exact || headings.find((h) => {
      const ch = clean(h);
      if (ch.includes(cc) || cc.includes(ch)) return true;
      const prefix = cc.slice(0, Math.min(cc.length, 6));
      return prefix.length >= 3 && ch.includes(prefix);
    });
    if (fuzzy && !matched.includes(fuzzy)) matched.push(fuzzy);
  }
  return matched;
}

export function getEpisodeCardHeadingsMap({ kbDstDir, planFile }) {
  // Returns { "Ch04-E01": ["⭐ 膜转运蛋白...", "⭐ 简单扩散...", "📎 脂双层..."], ... }
  const map = {};
  const epPlan = parseEpisodePlanMap(planFile);
  const cardsPath = path.join(kbDstDir, "03_概念卡.md");
  if (!epPlan.length || !fs.existsSync(cardsPath)) return map;

  const raw = fs.readFileSync(cardsPath, "utf8");
  const headings = Array.from(raw.matchAll(/^##\s+((?:⭐|📎)\s+.+)$/gm)).map((m) => m[1].trim());
  const clean = (s) => s.replace(/^[⭐📎]\s*|【重点】|【了解】|\s+/g, "").toLowerCase();

  for (const ep of epPlan) {
    const matched = [];
    for (const c of ep.concepts) {
      const cc = clean(c);
      const found = headings.find((h) => {
        const ch = clean(h);
        if (ch.includes(cc) || cc.includes(ch)) return true;
        const prefix = cc.slice(0, Math.min(cc.length, 6));
        return prefix.length >= 3 && ch.includes(prefix);
      });
      if (found && !matched.includes(found)) matched.push(found);
    }
    map[ep.epId] = matched;
  }
  return map;
}

export function formatV11KnowledgeBase({ courseId, courseTitle, kbSrcDir, kbDstDir, planFile }) {
  if (!fs.existsSync(kbSrcDir)) return { formatted: 0 };
  fs.mkdirSync(kbDstDir, { recursive: true });
  const epMap = parseEpisodePlanMap(planFile);
  let count = 0;

  for (const entry of fs.readdirSync(kbSrcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const src = path.join(kbSrcDir, entry.name);
    const dst = path.join(kbDstDir, entry.name);
    if (!entry.name.endsWith(".md")) {
      fs.copyFileSync(src, dst);
      continue;
    }
    const raw = fs.readFileSync(src, "utf8");
    if (entry.name.includes("概念树")) {
      fs.writeFileSync(dst, formatConceptTree(raw, { courseId, courseTitle, epMap }), "utf8");
      count++;
    } else if (entry.name.includes("概念卡")) {
      fs.writeFileSync(dst, formatConceptCards(raw, { courseId, courseTitle, epMap }), "utf8");
      count++;
    } else {
      fs.writeFileSync(dst, wrapSimpleReadingDoc(raw, { courseId, title: entry.name.replace(/\.md$/, "") }), "utf8");
      count++;
    }
  }
  return { formatted: count, episodesMapped: epMap.length };
}

// Standalone CLI entry
if (process.argv[1] && path.resolve(process.argv[1]).endsWith("format_v11_kb.mjs")) {
  const args = {};
  for (let i = 2; i < process.argv.length; i++) {
    if (process.argv[i].startsWith("--")) {
      const k = process.argv[i].slice(2);
      const v = process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[++i] : true;
      args[k] = v;
    }
  }
  const vaultRoot = args.vault || process.env.STUDY_VAULT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const courseId = args.course;
  const v11Dir = args.v11;
  if (!courseId || !v11Dir) {
    console.error("Usage: node format_v11_kb.mjs --course <id> --title <title> --v11 <v11ChapterDir>");
    process.exit(1);
  }
  const res = formatV11KnowledgeBase({
    courseId,
    courseTitle: args.title || courseId,
    kbSrcDir: path.join(v11Dir, "00_整章知识库"),
    kbDstDir: path.join(vaultRoot, "01_Courses", courseId, "00_知识库"),
    planFile: path.join(v11Dir, "04_0_分集策划表.md")
  });
  console.log("Formatted V11 KB:", res);
}
