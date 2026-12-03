#!/usr/bin/env node
/**
 * Unified Handoff Receiver for Study Workbench (Cloud AI -> Obsidian Vault / Video Studio).
 *
 * Accepts:
 *   1. A `.zip` bundle produced by a Cloud AI
 *   2. A local unpacked directory (containing `manifest.json` or `01_Courses/` / `02_Concepts/` / `_inbox/`)
 *   3. A plain-text / markdown handoff file (or stdin `--stdin`) containing:
 *        ===WB_FILE: <relative-path> ===
 *        <file content>
 *        ===END_WB_FILE===
 *      OR a standalone markdown note with YAML frontmatter (`type: video-digest | lesson | concept | course`)
 *
 * Usage:
 *   node pipeline/receive.mjs --input <zip|dir|txt> [--vault <path>] [--studio <path>] [--dry-run] [--overwrite] [--json]
 *   node pipeline/receive.mjs --stdin --vault <path> --json
 */
import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";
import {
  PIPELINE_DIR,
  VAULT_ROOT,
  STUDIO_ROOT,
  resolvePythonExe
} from "./paths.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const cur = argv[i];
    if (cur.startsWith("--")) {
      const k = cur.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[k] = next;
        i++;
      } else {
        args[k] = true;
      }
    } else if (!args.input) {
      args.input = cur;
    }
  }
  return args;
}

function parseFrontmatter(raw) {
  const m = String(raw || "").replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: raw || "", hasFm: false, rawFm: "" };
  const fmText = m[1];
  const body = m[2];
  const fm = {};
  let currentKey = null;
  for (const line of fmText.split(/\r?\n/)) {
    if (/^\s*#/.test(line) || !line.trim()) continue;
    const listMatch = line.match(/^\s*-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(fm[currentKey])) fm[currentKey] = [];
      fm[currentKey].push(listMatch[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      const val = kv[2].trim();
      if (val === "[]") fm[currentKey] = [];
      else if (val.startsWith("[") && val.endsWith("]")) {
        fm[currentKey] = val.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      } else if (val === "true") fm[currentKey] = true;
      else if (val === "false") fm[currentKey] = false;
      else fm[currentKey] = val.replace(/^["']|["']$/g, "");
    }
  }
  return { fm, body, hasFm: true, rawFm: fmText };
}

function safeSlug(s) {
  return String(s || "note")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80) || "note";
}

function extractUserSections(raw) {
  const headings = [
    "## 📝 学习笔记",
    "## 📝 阅读批注",
    "## 📝 看片笔记",
    "## 📝 我的笔记与反例",
    "## 🤖 AI 伴读与随堂自测记录"
  ];
  const saved = {};
  for (const h of headings) {
    const idx = raw.indexOf(h);
    if (idx === -1) continue;
    const afterHeading = idx + h.length;
    const nextH2 = raw.indexOf("\n## ", afterHeading);
    const nextSep = raw.indexOf("\n---", afterHeading);
    let end = raw.length;
    if (nextH2 !== -1) end = Math.min(end, nextH2);
    if (nextSep !== -1) end = Math.min(end, nextSep);
    const slice = raw.slice(afterHeading, end).trim();
    // Skip untouched placeholder lines
    const meaningful = slice
      .replace(/^>\s*随时(?:划词|对).*$/gm, "")
      .replace(/^-\s*我用自己的话复述本课核心：\s*$/gm, "")
      .replace(/^-\s*还没完全打通的疑问：\s*$/gm, "")
      .replace(/^-\s*我自己的直觉比喻或易混场景：\s*$/gm, "")
      .replace(/^-\s*$/gm, "")
      .trim();
    if (meaningful.length > 0) {
      saved[h] = slice;
    }
  }
  return saved;
}

function replaceSection(raw, heading, savedSlice) {
  const idx = raw.indexOf(heading);
  if (idx === -1) return raw.trimEnd() + `\n\n${heading}\n\n${savedSlice}\n`;
  const afterHeading = idx + heading.length;
  const nextH2 = raw.indexOf("\n## ", afterHeading);
  const nextSep = raw.indexOf("\n---", afterHeading);
  let end = raw.length;
  if (nextH2 !== -1) end = Math.min(end, nextH2);
  if (nextSep !== -1) end = Math.min(end, nextSep);
  return raw.slice(0, afterHeading) + `\n\n${savedSlice}\n` + raw.slice(end);
}

function setFmScalarOrList(fmBlock, key, value) {
  const lineRe = new RegExp(`^${key}:.*(?:\\r?\\n\\s+-.*)*`, "m");
  let formatted;
  if (Array.isArray(value)) {
    formatted = value.length
      ? `${key}:\n` + value.map((v) => `  - ${JSON.stringify(v)}`).join("\n")
      : `${key}: []`;
  } else if (typeof value === "boolean") {
    formatted = `${key}: ${value}`;
  } else {
    formatted = `${key}: ${value === "" ? '""' : JSON.stringify(String(value))}`;
  }
  if (lineRe.test(fmBlock)) return fmBlock.replace(lineRe, formatted);
  return fmBlock.trimEnd() + "\n" + formatted;
}

function mergeWithExistingNote(existingRaw, incomingRaw) {
  const oldP = parseFrontmatter(existingRaw);
  const newP = parseFrontmatter(incomingRaw);
  if (!oldP.hasFm || !newP.hasFm) return incomingRaw;

  let fmText = newP.rawFm;
  const oldStatus = String(oldP.fm.status || "").toLowerCase();
  if (oldStatus && oldStatus !== "todo") {
    fmText = setFmScalarOrList(fmText, "status", oldP.fm.status);
  }
  if (oldP.fm.last_studied) {
    fmText = setFmScalarOrList(fmText, "last_studied", oldP.fm.last_studied);
  }
  if (Array.isArray(oldP.fm.blindspots) && oldP.fm.blindspots.length > 0) {
    fmText = setFmScalarOrList(fmText, "blindspots", oldP.fm.blindspots);
  }
  if (oldP.fm.practice_done === true) {
    fmText = setFmScalarOrList(fmText, "practice_done", true);
  }

  let body = newP.body;
  const savedSections = extractUserSections(existingRaw);
  for (const [heading, slice] of Object.entries(savedSections)) {
    body = replaceSection(body, heading, slice);
  }
  return `---\n${fmText.trim()}\n---\n${body.replace(/^\r?\n/, "")}`;
}

function resolveSafeDestination(relPath, vaultRoot, studioRoot) {
  const norm = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const parts = norm.split("/").filter(Boolean);
  if (!parts.length || parts.some((p) => p === ".." || p === ".")) {
    throw new Error(`非法路径 (不允许 .. 或空路径): ${relPath}`);
  }
  if (parts[0] === ".obsidian" || parts[0] === ".git" || parts.includes(".env") || parts.includes("data.json")) {
    throw new Error(`安全拦截：禁止覆盖配置或密钥路径 (${relPath})`);
  }

  let cleanParts = parts;
  let base = null;
  if (parts[0] === "study-vault") {
    cleanParts = parts.slice(1);
    base = vaultRoot;
  } else if (parts[0] === "study-video-studio") {
    cleanParts = parts.slice(1);
    base = studioRoot;
  } else if (["01_Courses", "02_Concepts", "_inbox", "03_Daily", "Excalidraw"].includes(parts[0])) {
    base = vaultRoot;
  } else if (["workspace", "engine", "packs"].includes(parts[0])) {
    base = studioRoot;
  } else if (parts[0] === "remotion") {
    // Allow legacy remotion/src/episodes/* alias -> engine/src/*
    cleanParts = ["engine", ...parts.slice(1)];
    base = studioRoot;
  } else {
    throw new Error(`未允许的顶级落地目录 "${parts[0]}"（仅允许 01_Courses/02_Concepts/_inbox/study-video-studio 等）: ${relPath}`);
  }

  const target = path.resolve(base, ...cleanParts);
  const baseResolved = path.resolve(base);
  if (!target.startsWith(baseResolved + path.sep) && target !== baseResolved) {
    throw new Error(`路径越界拦截: ${relPath}`);
  }
  return {
    absPath: target,
    area: base === vaultRoot ? "vault" : "studio",
    relNormalized: cleanParts.join("/")
  };
}

function parseWbTextPayload(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const startRe = /^===\s*WB_FILE:\s*(.+?)\s*===\s*$/gm;
  const matches = [...text.matchAll(startRe)];

  if (matches.length > 0) {
    const files = [];
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const filePath = m[1].trim();
      const bodyStart = m.index + m[0].length + 1;
      const nextStart = i + 1 < matches.length ? matches[i + 1].index : text.length;
      let chunk = text.slice(bodyStart, nextStart);
      chunk = chunk.replace(/\n?===\s*END_WB_FILE\s*===\s*[\s\S]*$/m, "");
      // Also strip enclosing ```markdown ... ``` fence ONLY if the entire chunk is fenced cleanly
      const fenceM = chunk.match(/^\s*```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```\s*$/);
      if (fenceM) chunk = fenceM[1];
      files.push({ relPath: filePath, content: chunk.replace(/^\n+/, "").trimEnd() + "\n" });
    }
    return files;
  }

  // Single-note fallback via YAML frontmatter
  const parsed = parseFrontmatter(text);
  if (parsed.hasFm) {
    const tp = String(parsed.fm.type || "").toLowerCase();
    if (tp === "video-digest") {
      const titleSlug = safeSlug(parsed.fm.title || parsed.fm.author || "video_digest");
      return [{ relPath: `study-vault/_inbox/${titleSlug}.md`, content: text }];
    }
    if (tp === "concept") {
      const cid = safeSlug(parsed.fm.concept_id || parsed.fm.id || parsed.fm.title || "concept");
      return [{ relPath: `study-vault/02_Concepts/${cid}.md`, content: text }];
    }
    if (tp === "lesson" && parsed.fm.course) {
      const lid = safeSlug(parsed.fm.lesson_id || parsed.fm.title || "L01");
      return [{ relPath: `study-vault/01_Courses/${safeSlug(parsed.fm.course)}/${lid}.md`, content: text }];
    }
    if (tp === "course" && parsed.fm.course) {
      return [{ relPath: `study-vault/01_Courses/${safeSlug(parsed.fm.course)}/00_课程总览.md`, content: text }];
    }
  }

  // Fallback for bare markdown without frontmatter: if single clear H1 video digest or general note
  if (text.trim().startsWith("# ") || />\s*\[!abstract\]/.test(text)) {
    const h1 = (text.match(/^#\s+(.+)$/m) || [null, "云端整理笔记"])[1];
    return [{ relPath: `study-vault/_inbox/${safeSlug(h1)}.md`, content: text }];
  }

  throw new Error(
    "未能识别云端交付格式：请使用 `===WB_FILE: study-vault/... ===` 分隔多文件，或确保单篇笔记包含合法 YAML Frontmatter。"
  );
}

function walkDirFiles(rootDir) {
  const out = [];
  function walk(cur) {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      if (entry.name === "__MACOSX" || entry.name.startsWith(".DS_Store")) continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push({ relPath: path.relative(rootDir, full).replace(/\\/g, "/"), absPath: full });
    }
  }
  walk(rootDir);
  return out;
}

function handleExternalVideoManifest(manifest, vaultRoot, dryRun) {
  const script = path.join(vaultRoot, "_scripts", "import_external_video.mjs");
  if (!fs.existsSync(script)) {
    throw new Error(`找不到外部视频导入脚本: ${script}`);
  }
  const cmdArgs = [
    script,
    "--vault", vaultRoot,
    "--course", manifest.course,
    "--title", manifest.title || manifest.course,
    "--source", manifest.source_url || manifest.source,
    "--kind", manifest.kind === "skill" ? "skill" : "knowledge"
  ];
  if (manifest.online !== false) cmdArgs.push("--online");
  if (manifest.pages) cmdArgs.push("--pages", String(manifest.pages));
  if (manifest.accent) cmdArgs.push("--accent", manifest.accent);
  if (manifest.transcribe) cmdArgs.push("--transcribe");

  if (dryRun) {
    return { action: "external-video-dry-run", cmd: [process.execPath, ...cmdArgs] };
  }
  const out = execFileSync(process.execPath, cmdArgs, { encoding: "utf8" });
  return { action: "external-video", output: out.trim() };
}

function run() {
  const args = parseArgs(process.argv);
  const vaultRoot = path.resolve(args.vault || VAULT_ROOT);
  const studioRoot = path.resolve(args.studio || STUDIO_ROOT);
  const dryRun = Boolean(args["dry-run"]);
  const forceOverwrite = Boolean(args.overwrite);
  const jsonOut = Boolean(args.json);

  let items = [];
  let tempUnzipDir = null;
  let manifestObj = null;

  try {
    if (args.stdin) {
      const stdinText = fs.readFileSync(0, "utf8");
      items = parseWbTextPayload(stdinText);
    } else if (!args.input) {
      console.error("Usage: node receive.mjs --input <zip|dir|txt> [--stdin] [--vault <dir>] [--dry-run] [--overwrite] [--json]");
      process.exit(1);
    } else {
      const inp = path.resolve(args.input);
      if (!fs.existsSync(inp)) {
        throw new Error(`输入路径不存在: ${inp}`);
      }
      const st = fs.statSync(inp);
      if (st.isDirectory()) {
        const mf = path.join(inp, "manifest.json");
        if (fs.existsSync(mf)) manifestObj = JSON.parse(fs.readFileSync(mf, "utf8").replace(/^\uFEFF/, ""));
        items = walkDirFiles(inp)
          .filter((f) => f.relPath !== "manifest.json")
          .map((f) => ({ relPath: f.relPath, contentBuffer: fs.readFileSync(f.absPath) }));
      } else if (inp.toLowerCase().endsWith(".zip")) {
        tempUnzipDir = fs.mkdtempSync(path.join(os.tmpdir(), "wb_recv_"));
        const pyExe = resolvePythonExe();
        execFileSync(pyExe, ["-m", "zipfile", "-e", inp, tempUnzipDir], { stdio: "pipe" });
        // Unwrap single top-level directory inside zip if present
        const entries = fs.readdirSync(tempUnzipDir).filter((e) => e !== "__MACOSX");
        const baseDir = entries.length === 1 && fs.statSync(path.join(tempUnzipDir, entries[0])).isDirectory()
          ? path.join(tempUnzipDir, entries[0])
          : tempUnzipDir;
        const mf = path.join(baseDir, "manifest.json");
        if (fs.existsSync(mf)) manifestObj = JSON.parse(fs.readFileSync(mf, "utf8").replace(/^\uFEFF/, ""));
        items = walkDirFiles(baseDir)
          .filter((f) => f.relPath !== "manifest.json")
          .map((f) => ({ relPath: f.relPath, contentBuffer: fs.readFileSync(f.absPath) }));
      } else {
        const raw = fs.readFileSync(inp, "utf8");
        if (inp.toLowerCase().endsWith(".json")) {
          const parsedJson = JSON.parse(raw.replace(/^\uFEFF/, ""));
          if (Array.isArray(parsedJson)) {
            throw new Error("纯 JSON 概念数组请通过 `pipeline/adapters/concept_cards.py` 或 `===WB_FILE:` 包装提交");
          }
          manifestObj = parsedJson;
        } else {
          items = parseWbTextPayload(raw);
        }
      }
    }

    const landed = [];
    const touchedCourses = new Set();
    let touchedConcepts = false;
    let touchedStudio = false;

    if (manifestObj && manifestObj.route === "external-video" && (manifestObj.source_url || manifestObj.source)) {
      const extRes = handleExternalVideoManifest(manifestObj, vaultRoot, dryRun);
      landed.push(extRes);
    }

    for (const item of items) {
      const dest = resolveSafeDestination(item.relPath, vaultRoot, studioRoot);
      const isText = typeof item.content === "string" || /\.(md|txt|json|ts|tsx|py|mjs|js|css)$/i.test(dest.absPath);
      const textVal = isText
        ? (typeof item.content === "string" ? item.content : item.contentBuffer.toString("utf8"))
        : null;

      let finalContent = textVal;
      let merged = false;
      if (!forceOverwrite && isText && dest.area === "vault" && dest.absPath.toLowerCase().endsWith(".md") && fs.existsSync(dest.absPath)) {
        const existingRaw = fs.readFileSync(dest.absPath, "utf8");
        finalContent = mergeWithExistingNote(existingRaw, textVal);
        merged = true;
      }

      if (!dryRun) {
        fs.mkdirSync(path.dirname(dest.absPath), { recursive: true });
        if (isText) fs.writeFileSync(dest.absPath, finalContent, "utf8");
        else fs.writeFileSync(dest.absPath, item.contentBuffer);
      }

      if (dest.area === "vault") {
        if (dest.relNormalized.startsWith("01_Courses/")) {
          const cId = dest.relNormalized.split("/")[1];
          if (cId) touchedCourses.add(cId);
        }
        if (dest.relNormalized.startsWith("02_Concepts/")) touchedConcepts = true;
      } else {
        touchedStudio = true;
      }

      landed.push({
        path: dest.absPath,
        rel: `${dest.area}:${dest.relNormalized}`,
        mode: merged ? "merged" : "written"
      });
    }

    // Post-landing hooks: validate text courses + rebuild concept index
    const validations = [];
    if (!dryRun) {
      const validator = path.join(vaultRoot, "_scripts", "validate_text_course.mjs");
      for (const cId of touchedCourses) {
        const cDir = path.join(vaultRoot, "01_Courses", cId);
        const ov = path.join(cDir, "00_课程总览.md");
        if (!fs.existsSync(ov) || !fs.existsSync(validator)) continue;
        const { fm } = parseFrontmatter(fs.readFileSync(ov, "utf8"));
        if (fm.modality === "text") {
          try {
            const vOut = execFileSync(process.execPath, [validator, cDir], { encoding: "utf8" });
            validations.push({ course: cId, ok: true, report: vOut.trim() });
          } catch (err) {
            validations.push({
              course: cId,
              ok: false,
              report: ((err.stdout || "") + "\n" + (err.stderr || "")).trim()
            });
          }
        }
      }

      if (touchedConcepts) {
        const ccScript = path.join(PIPELINE_DIR, "adapters", "concept_cards.py");
        const conceptsDir = path.join(vaultRoot, "02_Concepts");
        if (fs.existsSync(ccScript)) {
          try {
            execFileSync(
              resolvePythonExe(),
              ["-c", `import sys; sys.path.insert(0, ${JSON.stringify(PIPELINE_DIR)}); from pathlib import Path; from adapters.concept_cards import rebuild_concepts_index; rebuild_concepts_index(Path(${JSON.stringify(conceptsDir)}))`],
              { stdio: "pipe" }
            );
          } catch (_) {}
        }
      }
    }

    const summary = {
      ok: validations.every((v) => v.ok),
      dryRun,
      landedCount: landed.length,
      landed,
      touchedCourses: Array.from(touchedCourses),
      touchedConcepts,
      touchedStudio,
      validations
    };

    if (jsonOut) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log(`${dryRun ? "🧪 [Dry Run] " : "✅ "}已接收并落地 ${landed.length} 个交付项：`);
      for (const l of landed) {
        console.log(`  - [${l.mode || l.action}] ${l.rel || l.output || ""}`);
      }
      for (const v of validations) {
        console.log(`\n${v.ok ? "✅ 质检通过" : "❌ 质检未通过"} (${v.course}):\n${v.report}`);
      }
      if (touchedStudio) {
        console.log(
          "\n🎬 检测到视频工厂产物，下一步请在 study-video-studio/engine 运行：\n" +
          "   npx tsc --noEmit && python scripts/validate_episode.py --stage code --episode <EpId>"
        );
      }
    }

    process.exit(summary.ok ? 0 : 2);
  } finally {
    if (tempUnzipDir && fs.existsSync(tempUnzipDir)) {
      fs.rmSync(tempUnzipDir, { recursive: true, force: true });
    }
  }
}

try {
  run();
} catch (err) {
  console.error("❌ 接包失败:", err.message || err);
  process.exit(1);
}
