#!/usr/bin/env node
/**
 * Obsidian Study Workbench v3 · 纯文本课程自动化质检脚本
 * 对齐规范：d:\agent\.agents\skills\study-text-lesson\SKILL.md
 *
 * 用法：
 *   node validate_text_course.mjs <课程目录路径 或 单个.md文件路径>
 *   node validate_text_course.mjs --all   # 扫描 study-vault/01_Courses/ 下全部 modality: text 课程
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_VAULT_ROOT = process.env.STUDY_VAULT_ROOT || path.resolve(SCRIPT_DIR, "..");

const MAX_AI_VISIBLE_CHARS = 5500;
const SOFT_MIN_CHARS = 900;

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: raw, hasFm: false };
  const fmText = m[1];
  const body = m[2];
  const fm = {};
  const lines = fmText.split(/\r?\n/);
  let currentKey = null;
  for (const line of lines) {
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
      let val = kv[2].trim();
      if (val === "[]") {
        fm[currentKey] = [];
      } else if (val.startsWith("[") && val.endsWith("]")) {
        fm[currentKey] = val
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
      } else if (val === "true") {
        fm[currentKey] = true;
      } else if (val === "false") {
        fm[currentKey] = false;
      } else {
        fm[currentKey] = val.replace(/^["']|["']$/g, "");
      }
    }
  }
  return { fm, body, hasFm: true };
}

function detectCourseKind(courseDir) {
  const overview = path.join(courseDir, "00_课程总览.md");
  if (!fs.existsSync(overview)) return null;
  const raw = fs.readFileSync(overview, "utf8");
  const { fm } = parseFrontmatter(raw);
  return fm.kind || null;
}

function validateLesson(filePath, courseKind) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const { fm, body, hasFm } = parseFrontmatter(raw);
  const errors = [];
  const warnings = [];
  const totalChars = raw.length;
  const cnChars = (body.match(/[\u4e00-\u9fff]/g) || []).length;

  // 1. Frontmatter 完整性
  if (!hasFm) {
    errors.push("缺少 YAML Frontmatter");
  } else {
    for (const req of ["type", "course", "lesson_id", "title", "modality", "status"]) {
      if (!fm[req]) errors.push(`Frontmatter 缺少必填字段: ${req}`);
    }
    if (fm.modality && fm.modality !== "text") {
      errors.push(`modality=${fm.modality}，纯文本课必须为 text`);
    }
    const css = Array.isArray(fm.cssclasses) ? fm.cssclasses : (fm.cssclasses ? [fm.cssclasses] : []);
    if (!css.includes("study-reading")) {
      errors.push("Frontmatter 缺少 cssclasses: [study-reading]");
    }
    if (!fm.source_path) {
      warnings.push("建议填写 source_path 溯源原始学习资料路径");
    }
  }

  // 2. 右侧 AI 伴读 5500 字符可见上限
  if (totalChars > MAX_AI_VISIBLE_CHARS) {
    errors.push(
      `全文长度 ${totalChars} 字符 > ${MAX_AI_VISIBLE_CHARS} 上限（超出右侧 AI 伴读 6000 字自动上下文窗口，请拆课或将长附表/长代码移入 _参考/）`
    );
  } else if (cnChars < SOFT_MIN_CHARS) {
    warnings.push(`中文正文仅 ${cnChars} 字（低于轻量课建议下限 ~1200 字，可能偏薄）`);
  }

  // 3. 必备骨架元素
  if (!/>\s*\[!abstract\]/i.test(body)) {
    errors.push("缺少顶部导读块 `> [!abstract] 本课 30 秒导读`");
  }
  const hasNotesHeading = /^##\s+.*学习笔记/m.test(body);
  const hasAiHeading = /^##\s+.*AI\s*伴读/m.test(body);
  if (!hasNotesHeading) warnings.push("建议包含 `## 📝 学习笔记` 区域");
  if (!hasAiHeading) warnings.push("建议包含 `## 🤖 AI 伴读与随堂自测记录` 区域");

  // 4. 反文字墙检查（是否有至少 1 个视觉结构：表格 / Mermaid / 代码或ASCII块 / 编号列表）
  const hasVisualAid =
    /\|.*\|[\r\n]+\|[\s:-]+\|/m.test(body) ||
    /```(?:mermaid|text|python|js|ts|bash|powershell)/i.test(body) ||
    /^\s*1\.\s+/m.test(body);
  if (!hasVisualAid) {
    warnings.push("正文未检测到表格、编号步骤、Mermaid 或 ASCII/代码块，请避免纯文字墙");
  }

  // 5. 公式人话释义检查：每个展示公式 $$...$$ 后 6 行内应有文字解释，而非直接跳下一标题
  const lines = body.split(/\r?\n/);
  let inDisplayMath = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const isSingleLineMath = /^\$\$.+\$\$$/.test(trimmed);
    const isFenceMath = trimmed === "$$";
    if (isSingleLineMath || (isFenceMath && inDisplayMath)) {
      inDisplayMath = false;
      const nextNonEmpty = lines.slice(i + 1, i + 6).find((l) => l.trim().length > 0) || "";
      if (!nextNonEmpty || /^#{1,4}\s/.test(nextNonEmpty.trim()) || /^---+$/.test(nextNonEmpty.trim())) {
        warnings.push(`第 ${i + 1} 行展示公式下方紧接标题/分割线，缺少“公式人话逐项翻译”`);
      }
    } else if (isFenceMath && !inDisplayMath) {
      inDisplayMath = true;
    }
  }

  // 6. 防剧透折叠块检查：检测未折叠的 [!note] 自检/答案块
  if (/>\s*\[!note\](?!-)\s*.*(?:自检|答案|示范)/i.test(body)) {
    errors.push("自检/参考答案块必须使用默认折叠语法 `> [!note]-`，禁止展开剧透");
  }

  // 7. 严格双轨收束校验（knowledge vs skill）
  const hasTipTask = />\s*\[!tip\]\s*.*动手任务/i.test(body);
  const yamlTask = typeof fm.practice_task === "string" ? fm.practice_task.trim() : "";
  if (courseKind === "knowledge") {
    if (yamlTask) {
      errors.push(`课程为 kind: knowledge，但 YAML practice_task 非空（反焦虑规则：知识课不留驾驶舱待办作业）`);
    }
    if (hasTipTask) {
      errors.push(`课程为 kind: knowledge，正文不应包含 \`> [!tip] 本课最小动手任务\`（请改为折叠自检题 \`> [!note]-\`）`);
    }
    if (!/>\s*\[!note\]-/i.test(body)) {
      warnings.push("knowledge 课建议在文末提供 1–2 道默认折叠自检题 `> [!note]-`");
    }
  } else if (courseKind === "skill") {
    if (!yamlTask) {
      errors.push("课程为 kind: skill，但 YAML `practice_task` 为空（无法同步到首页驾驶舱待实操清单）");
    }
    if (!hasTipTask) {
      warnings.push("课程为 kind: skill，建议在正文文末配 1 个 `> [!tip] 本课最小动手任务` 与 YAML 呼应");
    }
  }

  // 8. 禁用机器噪音前缀
  if (/^\s*[FRA]\s{2,}\S+｜/m.test(body)) {
    errors.push("正文泄露了内部 FRA 原子清单格式，请改写为面向人类阅读的自然段落");
  }

  return {
    file: path.basename(filePath),
    courseKind: courseKind || "unknown",
    totalChars,
    cnChars,
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

function validateTarget(targetPath) {
  const stat = fs.statSync(targetPath);
  const results = [];
  if (stat.isFile()) {
    const courseKind = detectCourseKind(path.dirname(targetPath));
    results.push(validateLesson(targetPath, courseKind));
  } else {
    const courseKind = detectCourseKind(targetPath);
    const files = fs
      .readdirSync(targetPath)
      .filter((f) => f.endsWith(".md") && !f.startsWith("00_") && !f.startsWith("_"))
      .sort();
    for (const f of files) {
      results.push(validateLesson(path.join(targetPath, f), courseKind));
    }
  }
  return results;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node validate_text_course.mjs <courseDir|lessonFile> | --all");
  process.exit(1);
}

let allReports = [];
if (args[0] === "--all") {
  const root = path.join(DEFAULT_VAULT_ROOT, "01_Courses");
  for (const dir of fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const cDir = path.join(root, dir.name);
    const ov = path.join(cDir, "00_课程总览.md");
    if (!fs.existsSync(ov)) continue;
    const { fm } = parseFrontmatter(fs.readFileSync(ov, "utf8"));
    if (fm.modality === "text") {
      allReports.push({ course: dir.name, kind: fm.kind || "unknown", lessons: validateTarget(cDir) });
    }
  }
} else {
  const target = path.resolve(args[0]);
  allReports.push({ course: path.basename(target), lessons: validateTarget(target) });
}

let totalErr = 0;
let totalWarn = 0;
for (const rep of allReports) {
  console.log(`\n=== ${rep.course}${rep.kind ? ` (kind: ${rep.kind})` : ""} ===`);
  for (const l of rep.lessons) {
    totalErr += l.errors.length;
    totalWarn += l.warnings.length;
    const badge = l.ok ? (l.warnings.length ? "WARN" : "PASS") : "FAIL";
    console.log(`  [${badge}] ${l.file} | ${l.totalChars} chars (${l.cnChars} 中文)`);
    for (const e of l.errors) console.log(`         ❌ ${e}`);
    for (const w of l.warnings) console.log(`         ⚠️ ${w}`);
  }
}
console.log(`\nSummary: errors=${totalErr}, warnings=${totalWarn}`);
process.exit(totalErr === 0 ? 0 : 1);
