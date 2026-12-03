#!/usr/bin/env node
/**
 * Import a legacy text course from learning-lab-v2/knowledge/<course> into study-vault.
 * Usage:
 *   node import_legacy_course.mjs --course mei-hua-yi-shu --title "梅花易数"
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const DEFAULT_VAULT_ROOT = process.env.STUDY_VAULT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKBENCH_ROOT = process.env.STUDY_WORKBENCH_ROOT || path.resolve(DEFAULT_VAULT_ROOT, "..");

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i].startsWith("--")) {
    const k = process.argv[i].slice(2);
    const v = process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[++i] : true;
    args[k] = v;
  }
}

const courseId = args.course;
const courseTitle = args.title || courseId;
const legacyRoot = args.from || path.join(WORKBENCH_ROOT, "learning-lab-v2", "knowledge", courseId || "");
const vaultRoot = args.vault || DEFAULT_VAULT_ROOT;
const dst = path.join(vaultRoot, "01_Courses", courseId);

if (!courseId || !fs.existsSync(legacyRoot)) {
  console.error("Course not found:", legacyRoot);
  process.exit(1);
}

fs.mkdirSync(dst, { recursive: true });
for (const d of ["02_Concepts", "03_Daily", "_inbox"]) {
  fs.mkdirSync(path.join(vaultRoot, d), { recursive: true });
}

const sourcesDir = path.join(legacyRoot, "sources");
let sourcePath = "";
if (fs.existsSync(sourcesDir)) {
  const first = fs.readdirSync(sourcesDir)[0];
  if (first) sourcePath = path.join(sourcesDir, first).replace(/\\/g, "/");
}

const mapping = [
  { from: "lecture.md", to: "01_讲义.md", suffix: "01", label: "核心讲义", status: "learning" },
  { from: "concepts.md", to: "02_概念卡.md", suffix: "02", label: "概念速查", status: "done" },
  { from: "examples.md", to: "03_经典案例.md", suffix: "03", label: "经典案例", status: "todo" },
  { from: "study-plan.md", to: "04_学习计划.md", suffix: "04", label: "学习计划", status: "learning" }
];

let count = 0;
for (const m of mapping) {
  const srcFile = path.join(legacyRoot, m.from);
  if (!fs.existsSync(srcFile)) continue;
  const raw = fs.readFileSync(srcFile, "utf8").replace(/^---[\s\S]*?---\r?\n/, "");
  const fm = [
    "---",
    "type: lesson",
    `course: ${courseId}`,
    `lesson_id: ${courseId}-${m.suffix}`,
    `title: "${courseTitle} · ${m.label}"`,
    "modality: text",
    `status: ${m.status}`,
    "stage: 2",
    `source_path: "${sourcePath}"`,
    "last_studied:",
    "blindspots: []",
    "practice_task: \"\"",
    "practice_done: false",
    "tags:",
    "  - study/text",
    `  - course/${courseId}`,
    "---",
    ""
  ].join("\n");
  fs.writeFileSync(path.join(dst, m.to), fm + raw, "utf8");
  count++;
}

if (fs.existsSync(path.join(legacyRoot, "map.svg"))) {
  fs.copyFileSync(path.join(legacyRoot, "map.svg"), path.join(dst, "map.svg"));
}

console.log(`Migrated ${count} files for ${courseId} -> ${dst}`);
