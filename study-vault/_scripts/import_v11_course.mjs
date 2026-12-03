#!/usr/bin/env node
/**
 * V11 Course Importer for Obsidian Study Workbench
 * Usage:
 *   node import_v11_course.mjs --course bio-ch04 --title "细胞生物学 · Ch04 物质的跨膜运输" --v11 "d:\agent\tmp\ch04\_workspace_产物交付区\Ch04" --videos "d:\agent\bio-voice\Ch04"
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { formatV11KnowledgeBase, getEpisodeCardHeadingsMap, resolveCardHeadingsByNames } from "./format_v11_kb.mjs";

const DEFAULT_VAULT_ROOT = process.env.STUDY_VAULT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      args[k] = v;
    }
  }
  return args;
}

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const args = parseArgs(process.argv);
const vaultRoot = args.vault || DEFAULT_VAULT_ROOT;
const courseId = args.course;
const courseTitle = args.title || courseId;
const v11Dir = args.v11;
const videosDir = args.videos;

if (!courseId || !v11Dir || !videosDir) {
  console.error("Usage: node import_v11_course.mjs --course <id> --title <title> --v11 <v11Dir> --videos <videosDir>");
  process.exit(1);
}

const courseDir = path.join(vaultRoot, "01_Courses", courseId);
fs.mkdirSync(courseDir, { recursive: true });

// 1. Format & import chapter knowledge base into Human + AI reading format
const kbSrc = path.join(v11Dir, "00_整章知识库");
const kbDst = path.join(courseDir, "00_知识库");
const planSrc = path.join(v11Dir, "04_0_分集策划表.md");
if (fs.existsSync(kbSrc)) {
  formatV11KnowledgeBase({
    courseId,
    courseTitle,
    kbSrcDir: kbSrc,
    kbDstDir: kbDst,
    planFile: planSrc
  });
}
if (fs.existsSync(planSrc)) {
  fs.copyFileSync(planSrc, path.join(courseDir, "00_分集策划表.md"));
}
const epCardsMap = getEpisodeCardHeadingsMap({ kbDstDir: kbDst, planFile: planSrc });

// 2. Scan videos
const videoFiles = fs.existsSync(videosDir)
  ? fs.readdirSync(videosDir).filter((f) => f.toLowerCase().endsWith(".mp4"))
  : [];

// 3. Scan episode dirs
const epDirs = fs
  .readdirSync(v11Dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("00_"))
  .map((d) => d.name)
  .sort();

const episodesSummary = [];
let detectedCourseKind = args.kind === "skill" ? "skill" : (args.kind === "knowledge" ? "knowledge" : "");

for (const epId of epDirs) {
  const epPath = path.join(v11Dir, epId);
  const scriptFile = path.join(epPath, "01_文稿", "04_script.json");
  const timelineFile = path.join(epPath, "02_导演与时间轴", "timeline.json");

  const scriptData = fs.existsSync(scriptFile) ? JSON.parse(fs.readFileSync(scriptFile, "utf8").replace(/^\uFEFF/, "")) : {};
  const timelineData = fs.existsSync(timelineFile) ? JSON.parse(fs.readFileSync(timelineFile, "utf8").replace(/^\uFEFF/, "")) : {};

  if (!detectedCourseKind && (scriptData.courseKind === "skill" || scriptData.courseKind === "knowledge")) {
    detectedCourseKind = scriptData.courseKind;
  }

  const title = scriptData.title || timelineData.title || epId;
  const matchedVideo = videoFiles.find((f) => f.toLowerCase().includes(epId.toLowerCase()));
  const videoAbsPath = matchedVideo ? path.join(videosDir, matchedVideo) : "";

  // Compute shot timeline
  const bpm = Number(timelineData.bpm) || 120;
  const secPerBeat = 60 / bpm;
  const shots = Array.isArray(timelineData.shots) ? timelineData.shots : [];
  let cursorSec = 0;
  const shotLines = [];
  for (const sh of shots) {
    const startTs = fmtSec(cursorSec);
    const durBeats = (Number(sh.beats) || 0) + (Number(sh.holdBeats) || 0);
    const text = (sh.subtitleText || sh.ttsText || "").replace(/\r?\n/g, " ").trim();
    const emphasis = Array.isArray(sh.emphasisWords) && sh.emphasisWords.length
      ? ` *(重点: ${sh.emphasisWords.join(" / ")})*`
      : "";
    if (text) {
      shotLines.push(`- [${startTs}] **${sh.shotId || ""}** ${text}${emphasis}`);
    }
    cursorSec += durBeats * secPerBeat;
  }

  const totalDurFormatted = fmtSec(timelineData.totalSec || cursorSec);
  const yamlPath = (p) => p.replace(/\\/g, "/");
  // V5.1: prefer exact coveredCards from 04_script.json, fallback to 04_0_分集策划表.md
  const cardHeadings = (Array.isArray(scriptData.coveredCards) && scriptData.coveredCards.length)
    ? resolveCardHeadingsByNames(kbDst, scriptData.coveredCards)
    : (epCardsMap[epId] || []);
  const cardEmbedBlock = cardHeadings.length
    ? [
        "---",
        "",
        `## 🧩 本集核心概念卡（${cardHeadings.length} 张 · 与总库单源同步）`,
        "",
        ...cardHeadings.flatMap((h) => [`![[00_知识库/03_概念卡#${h}]]`, ""])
      ]
    : [];

  // V5.1: collapsible new terms glossary block when provided in 04_script.json
  const termsList = Array.isArray(scriptData.terms) ? scriptData.terms.filter((t) => t && (t.term || t.fullName)) : [];
  const termsBlock = termsList.length
    ? [
        `> [!info]- 🏷️ 本集新术语速查（${termsList.length} 个 · 点击展开）`,
        ...termsList.map((t) => {
          const head = t.fullName && t.term && t.fullName !== t.term
            ? `**${t.fullName}**（${t.term}）`
            : `**${t.term || t.fullName}**`;
          const seg = t.firstSeg ? ` *(${t.firstSeg} 首次出现)*` : "";
          return `> - ${head}：${t.gloss || ""}${seg}`;
        }),
        ""
      ]
    : [];

  const seedPractice = (scriptData.courseKind === "skill" || detectedCourseKind === "skill")
    && scriptData.closureSeeds && typeof scriptData.closureSeeds.practiceTask === "string"
    ? scriptData.closureSeeds.practiceTask.trim()
    : "";

  // Pure-text structured reading lecture: prefer standalone 01_文稿/reading_note.md (decoupled from script),
  // fallback to legacy scriptData.readingNote for backward compatibility.
  let readingNote = "";
  const readingNoteCandidates = [
    path.join(epPath, "01_文稿", "reading_note.md"),
    path.join(epPath, "01_文稿", "04_reading_note.md"),
  ];
  for (const rnPath of readingNoteCandidates) {
    if (fs.existsSync(rnPath)) {
      const rawRn = fs.readFileSync(rnPath, "utf8").replace(/^\uFEFF/, "");
      readingNote = rawRn.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
      if (readingNote) break;
    }
  }
  if (!readingNote && typeof scriptData.readingNote === "string") {
    readingNote = scriptData.readingNote.trim();
  }
  const readingNoteBlock = readingNote
    ? [
        "---",
        "",
        "## 📖 纯文本精读讲义（不想看视频时点上方「📖 纯文本模式」直接读）",
        "",
        readingNote,
        ""
      ]
    : [];

  const rawProse = typeof scriptData.fullProse === "string" ? scriptData.fullProse.trim() : "";
  const proseBlock = readingNote
    ? (rawProse
        ? [
            "---",
            "",
            "> [!note]- 📄 完整口播散文稿（点击展开）",
            ...rawProse.split(/\r?\n/).map((line) => (line.trim() ? `> ${line}` : ">")),
            ""
          ]
        : [])
    : [
        "---",
        "",
        "## 📄 完整讲解稿",
        "",
        rawProse || "（暂无完整讲解稿）",
        ""
      ];

  const md = [
    "---",
    "type: episode",
    `course: ${courseId}`,
    `episode_id: ${epId}`,
    `title: "${title.replace(/"/g, '\\"')}"`,
    "modality: video",
    "status: todo",
    "stage: 1",
    `duration: "${totalDurFormatted}"`,
    `video_path: "${yamlPath(videoAbsPath)}"`,
    `v11_dir: "${yamlPath(epPath)}"`,
    "last_studied:",
    "blindspots: []",
    `practice_task: "${seedPractice.replace(/"/g, '\\"')}"`,
    "practice_done: false",
    "tags:",
    "  - study/video",
    `  - course/${courseId}`,
    "---",
    "",
    `# ${epId} · ${title}`,
    "",
    `> 返回 [[00_课程总览]] ｜ 时长约 \`${totalDurFormatted}\` ｜ 点击下方分镜中的 \`[MM:SS]\` 可直接跳帧播放`,
    "",
    "## 🎬 教学视频",
    "",
    "```study-video",
    videoAbsPath || "(未找到对应 MP4，请填入本地路径)",
    "```",
    "",
    ...termsBlock,
    ...cardEmbedBlock,
    ...readingNoteBlock,
    "---",
    "",
    "## 📝 看片笔记（按 `Ctrl+Alt+T` 插入当前时间戳）",
    "",
    "- ",
    "",
    "---",
    "",
    "## 🤖 AI 伴读与随堂自测",
    "",
    "> 在右侧对 AI 说：「解释刚才这一段」「看下当前画面」「出 3 道随堂自测」「把刚才聊的重点写进本页笔记」；看完点右侧 `🏁 本课收尾`！",
    "",
    "---",
    "",
    "## 📖 分镜字幕与可点击时间轴",
    "",
    ...(shotLines.length ? shotLines : ["（暂无 timeline.json 分镜数据）"]),
    "",
    ...proseBlock
  ].join("\n");

  fs.writeFileSync(path.join(courseDir, `${epId}.md`), md, "utf8");
  episodesSummary.push({ epId, title, totalDurFormatted, hasVideo: Boolean(videoAbsPath) });
}

// 4. Write course index
const finalCourseKind = detectedCourseKind || "knowledge";
const finalAccent = args.accent || (finalCourseKind === "skill" ? "amber" : "teal");
const indexMd = [
  "---",
  "type: course",
  `course: ${courseId}`,
  `title: "${courseTitle.replace(/"/g, '\\"')}"`,
  "modality: video",
  `kind: ${finalCourseKind}`,
  `accent: ${finalAccent}`,
  "status: active",
  "stage: 1",
  "tags:",
  "  - study/course",
  "---",
  "",
  `# 🎬 ${courseTitle}`,
  "",
  "> 返回 [[00_Dashboard/学习总览|学习总览]]",
  "",
  "## 📺 剧集列表",
  "",
  "| 集号 | 标题 | 时长 | 视频状态 |",
  "|---|---|---|:---:|",
  ...episodesSummary.map(
    (e) => `| [[${e.epId}]] | ${e.title} | ${e.totalDurFormatted} | ${e.hasVideo ? "✅ 已关联" : "⚠️ 缺 MP4"} |`
  ),
  "",
  "## 📚 本章知识库（V11 自动同步）",
  "",
  fs.existsSync(path.join(kbDst, "01_FRA原子清单.md")) ? "- [[00_知识库/01_FRA原子清单|01 · FRA 原子清单]]" : "",
  fs.existsSync(path.join(kbDst, "02_概念树.md")) ? "- [[00_知识库/02_概念树|02 · 概念树]]" : "",
  fs.existsSync(path.join(kbDst, "03_概念卡.md")) ? "- [[00_知识库/03_概念卡|03 · 概念卡]]" : "",
  fs.existsSync(path.join(courseDir, "00_分集策划表.md")) ? "- [[00_分集策划表|00 · 分集策划表]]" : "",
  ""
].filter((l) => l !== undefined).join("\n");

fs.writeFileSync(path.join(courseDir, "00_课程总览.md"), indexMd, "utf8");
console.log(`Imported ${episodesSummary.length} episodes into ${courseDir}`);
