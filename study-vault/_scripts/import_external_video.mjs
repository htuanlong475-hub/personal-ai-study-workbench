#!/usr/bin/env node
/**
 * Unified External Video Importer for Obsidian Study Workbench v3
 * Supports:
 *   1. Bilibili URL / BV id (via D:\agent\tools\bili.py + local Whisper fallback)
 *   2. YouTube URL / Playlist (via D:\agent\tools\yt-dlp.exe + official/auto subs or Whisper fallback)
 *   3. Local MP4 file or directory of MP4 files (reads companion .srt/.vtt or optional Whisper)
 *
 * Outputs:
 *   - 01_Courses/<course>/00_课程总览.md (active course card on Dashboard)
 *   - 01_Courses/<course>/<EpId>.md (study-video player + clickable [MM:SS] transcript + YAML)
 *   - 01_Courses/<course>/.meta/<EpId>/02_导演与时间轴/timeline.json (exact ±22s AI Companion context)
 *
 * Usage examples:
 *   node import_external_video.mjs --course math-3b1b --title "线性代数的本质" --source "https://www.bilibili.com/video/BV1ys411472E" --kind knowledge
 *   node import_external_video.mjs --course cs-reducible --title "Reducible 算法可视化" --source "https://www.youtube.com/watch?v=..." --kind knowledge
 *   node import_external_video.mjs --course my-local --title "本地课程" --source "D:\videos\lesson01.mp4" --kind skill --transcribe
 */
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { execFileSync } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(__filename);
const DEFAULT_VAULT_ROOT = process.env.STUDY_VAULT_ROOT || path.resolve(SCRIPT_DIR, "..");
const WORKBENCH_ROOT = process.env.STUDY_WORKBENCH_ROOT || path.resolve(DEFAULT_VAULT_ROOT, "..");
const TOOLS_DIR = process.env.STUDY_TOOLS_DIR || path.join(WORKBENCH_ROOT, "tools");
const BILI_FETCH_PY = path.join(SCRIPT_DIR, "bili_fetch.py");
const TRANSCRIBE_PY = path.join(TOOLS_DIR, "transcribe.py");
const VIDEO_STORE_ROOT = process.env.STUDY_CACHE_ROOT
  ? path.join(process.env.STUDY_CACHE_ROOT, "study-imports")
  : path.join(WORKBENCH_ROOT, "video-cache", "study-imports");
const YT_DLP = fs.existsSync(path.join(TOOLS_DIR, "yt-dlp.exe"))
  ? path.join(TOOLS_DIR, "yt-dlp.exe")
  : "yt-dlp";

function resolvePythonExe() {
  const envPy = process.env.STUDY_PYTHON || process.env.PYTHON_EXE;
  if (envPy && fs.existsSync(envPy)) return envPy;
  const cands = [
    path.join(WORKBENCH_ROOT, ".venv", process.platform === "win32" ? "Scripts\\python.exe" : "bin/python"),
    path.join(os.homedir(), "AppData", "Local", "Programs", "Python", "Python39", "python.exe"),
    "python3",
    "python"
  ];
  for (const c of cands) {
    if (c === "python" || c === "python3") {
      try { execFileSync(c, ["--version"], { stdio: "ignore" }); return c; } catch (_) {}
    } else if (fs.existsSync(c)) return c;
  }
  return "python";
}
const PYTHON_EXE = resolvePythonExe();

function parsePageSelection(spec, total) {
  if (!spec || spec === "1") return [1];
  if (String(spec).toLowerCase() === "all") return Array.from({ length: total }, (_, i) => i + 1);
  const out = new Set();
  for (const part of String(spec).split(",")) {
    const trimmed = part.trim();
    if (/^\d+-\d+$/.test(trimmed)) {
      const [a, b] = trimmed.split("-").map(Number);
      for (let i = Math.max(1, a); i <= Math.min(total, b); i++) out.add(i);
    } else if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed);
      if (n >= 1 && n <= total) out.add(n);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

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
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

function parseSrtOrVtt(raw) {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const blocks = text.split(/\n{2,}/);
  const segs = [];
  const toSec = (ts) => {
    const clean = ts.trim().replace(",", ".");
    const parts = clean.split(":").map(Number);
    if (parts.some(isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  };
  let idx = 1;
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const tsIdx = lines.findIndex((l) => l.includes("-->"));
    if (tsIdx === -1) continue;
    const [rawStart, rawEnd] = lines[tsIdx].split("-->").map((s) => s.trim().split(/\s+/)[0]);
    const start = toSec(rawStart);
    const end = Math.max(start + 0.2, toSec(rawEnd));
    const body = lines
      .slice(tsIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!body) continue;
    // Deduplicate rolling auto-subs repeating exact previous text
    if (segs.length && segs[segs.length - 1].text === body) {
      segs[segs.length - 1].end = end;
      continue;
    }
    segs.push({ id: `S${String(idx++).padStart(3, "0")}`, start, end, text: body });
  }
  return segs;
}

function runWhisperTranscribe(mediaPath, outSrtPath, model = "small", lang = null) {
  if (!fs.existsSync(PYTHON_EXE) || !fs.existsSync(TRANSCRIBE_PY)) {
    console.warn("[warn] Python39 or transcribe.py not found; skipping local Whisper.");
    return false;
  }
  const cmdArgs = [TRANSCRIBE_PY, mediaPath, "--model", model, "--out", outSrtPath];
  if (lang) cmdArgs.push("--language", lang);
  console.log(`[whisper] transcribing ${path.basename(mediaPath)} (model=${model})...`);
  execFileSync(PYTHON_EXE, cmdArgs, { stdio: "inherit" });
  return fs.existsSync(outSrtPath) && fs.statSync(outSrtPath).size > 20;
}

function buildTimelineShots(segs) {
  const shots = [];
  let prevEnd = 0;
  for (const seg of segs) {
    if (seg.start > prevEnd + 0.05) {
      shots.push({
        shotId: `${seg.id}_gap`,
        beats: Number((seg.start - prevEnd).toFixed(2)),
        holdBeats: 0,
        subtitleText: ""
      });
    }
    shots.push({
      shotId: seg.id,
      beats: Number(Math.max(0.2, seg.end - seg.start).toFixed(2)),
      holdBeats: 0,
      subtitleText: seg.text
    });
    prevEnd = seg.end;
  }
  return shots;
}

function writeEpisodeFiles({ vaultRoot, courseId, epId, title, videoAbs, sourceUrl, segs, durationSec }) {
  const courseDir = path.join(vaultRoot, "01_Courses", courseId);
  fs.mkdirSync(courseDir, { recursive: true });

  const totalSec = durationSec || (segs.length ? segs[segs.length - 1].end : 0);
  const durStr = totalSec > 0 ? fmtSec(totalSec) : "未知";

  // Write V11-compatible timeline.json so Study Workbench Bridge AI Companion reads exact ±22s shots
  const metaDir = path.join(courseDir, ".meta", epId, "02_导演与时间轴");
  fs.mkdirSync(metaDir, { recursive: true });
  fs.writeFileSync(
    path.join(metaDir, "timeline.json"),
    JSON.stringify({
      episodeId: epId,
      title,
      bpm: 60,
      totalSec,
      shots: buildTimelineShots(segs)
    }, null, 2),
    "utf8"
  );

  const v11CompatDir = path.join(courseDir, ".meta", epId).replace(/\\/g, "/");
  const subtitleLines = segs.length
    ? segs.map((s) => `- [${fmtSec(s.start)}] ${s.text}`)
    : [/^https?:\/\//i.test(videoAbs)
        ? "（当前为🌐免下载在线直连模式：自动同步 B 站登录态并进入纯播放器，支持直接记时间戳、AI 截帧与一键「⬇️ 转本地高清」。）"
        : "（暂未提取到字幕，播放时依然可勾选「附带当前视频画面」或随时截帧问右侧 AI；也可点上方「🎙️ 生成字幕」离线生成字幕。）"];

  const md = [
    "---",
    "type: episode",
    `course: ${courseId}`,
    `episode_id: ${epId}`,
    `title: "${title.replace(/"/g, '\\"')}"`,
    "modality: video",
    "status: todo",
    "stage: 1",
    `duration: "${durStr}"`,
    `video_path: "${videoAbs.replace(/\\/g, "/")}"`,
    `v11_dir: "${v11CompatDir}"`,
    `source_url: "${sourceUrl || ""}"`,
    "last_studied:",
    "blindspots: []",
    "practice_task: \"\"",
    "practice_done: false",
    "tags:",
    "  - study/video",
    `  - course/${courseId}`,
    "---",
    "",
    `# ${epId} · ${title}`,
    "",
    `> 返回 [[00_课程总览]] ｜ 时长 \`${durStr}\`${sourceUrl ? ` ｜ [原视频链接](${sourceUrl})` : ""} ｜ 点击下方字幕 \`[MM:SS]\` 可直接跳帧播放`,
    "",
    "## 🎬 教学视频",
    "",
    "```study-video",
    videoAbs,
    "```",
    "",
    "---",
    "",
    "## 📝 看片笔记（点上方「📍 插入时间戳」或按 `Ctrl+Alt+T`）",
    "",
    "- ",
    "",
    "---",
    "",
    "## 🤖 AI 伴读与随堂自测",
    "",
    "> 暂停视频即可在右侧问 AI（已自动对齐当前前后 22 秒字幕；需看图时勾选「附带当前视频画面」）。看完点右侧 `🏁 本课收尾`！",
    "",
    "---",
    "",
    "## 📖 字幕与可点击时间轴",
    "",
    ...subtitleLines,
    ""
  ].join("\n");

  const epFile = path.join(courseDir, `${epId}.md`);
  fs.writeFileSync(epFile, md, "utf8");
  return { epId, title, durStr, segCount: segs.length, hasVideo: fs.existsSync(videoAbs) };
}

function updateCourseOverview({ vaultRoot, courseId, courseTitle, kind, accent, sourceUrl, allRemotePages }) {
  const courseDir = path.join(vaultRoot, "01_Courses", courseId);
  const overviewPath = path.join(courseDir, "00_课程总览.md");

  const epFiles = fs.readdirSync(courseDir)
    .filter((f) => f.endsWith(".md") && f !== "00_课程总览.md")
    .sort((a, b) => a.localeCompare(b, "zh-CN", { numeric: true }));

  const importedMap = new Map();
  for (const f of epFiles) {
    const raw = fs.readFileSync(path.join(courseDir, f), "utf8");
    const epId = f.replace(/\.md$/, "");
    const titleM = raw.match(/^title:\s*"?([^"\r\n]+)"?/m);
    const durM = raw.match(/^duration:\s*"?([^"\r\n]+)"?/m);
    importedMap.set(epId, {
      epId,
      title: titleM ? titleM[1].trim() : epId,
      dur: durM ? durM[1].trim() : "—"
    });
  }

  let rows = [];
  if (Array.isArray(allRemotePages) && allRemotePages.length > 1) {
    for (const p of allRemotePages) {
      const epId = `P${String(p.page).padStart(2, "0")}`;
      if (importedMap.has(epId)) {
        const it = importedMap.get(epId);
        rows.push(`| [[${epId}]] | ${it.title} | ${it.dur} | ✅ 已导入 |`);
      } else {
        rows.push(`| \`${epId}\` | ${p.part} | ${fmtSec(p.duration)} | ⏳ 按需导入 |`);
      }
    }
  } else {
    rows = Array.from(importedMap.values()).map((it) => `| [[${it.epId}]] | ${it.title} | ${it.dur} | ✅ 已导入 |`);
  }

  const md = [
    "---",
    "type: course",
    `course: ${courseId}`,
    `title: "${courseTitle.replace(/"/g, '\\"')}"`,
    "modality: video",
    `kind: ${kind}`,
    `accent: ${accent}`,
    "status: active",
    "stage: 1",
    `source_url: "${sourceUrl || ""}"`,
    "tags:",
    "  - study/course",
    "---",
    "",
    `# 🎬 ${courseTitle}`,
    "",
    `> 返回 [[00_Dashboard/学习总览|学习总览]]${sourceUrl ? ` ｜ [原课程来源](${sourceUrl})` : ""}`,
    "",
    "## 📺 剧集列表",
    "",
    "| 集号 | 标题 | 时长 | 状态 |",
    "|---|---|---|:---:|",
    ...rows,
    ...(Array.isArray(allRemotePages) && allRemotePages.length > importedMap.size
      ? [
          "",
          "> **继续按需导入后续分P**：对我说「导入这门课的 P02–P04」，或运行：",
          "> ```powershell",
          `> node study-vault/_scripts/import_external_video.mjs --course ${courseId} --title "${courseTitle}" --source "${sourceUrl}" --pages 2-4 --transcribe`,
          "> ```"
        ]
      : []),
    ""
  ].join("\n");

  fs.writeFileSync(overviewPath, md, "utf8");
}

function isBilibili(src) {
  return /bilibili\.com|b23\.tv|^BV[0-9A-Za-z]{8,}/i.test(src);
}

function isYouTube(src) {
  return /youtube\.com|youtu\.be/i.test(src);
}

async function importBilibili({ source, pagesSpec, onlineOnly, wantTranscribe, whisperModel, lang, outStoreDir }) {
  const infoJson = execFileSync(PYTHON_EXE, [BILI_FETCH_PY, "info", source], { encoding: "utf8" });
  const info = JSON.parse(infoJson);
  const allPages = info.pages || [];
  const selectedNums = parsePageSelection(pagesSpec || (onlineOnly ? "all" : "1"), allPages.length);
  const results = [];

  if (!onlineOnly) fs.mkdirSync(outStoreDir, { recursive: true });

  for (const pNum of selectedNums) {
    const pObj = allPages.find((x) => x.page === pNum);
    if (!pObj) continue;
    const epId = allPages.length > 1 ? `P${String(pNum).padStart(2, "0")}` : "E01";
    const partTitle = pObj.part && pObj.part !== `0${pNum}` && pObj.part !== String(pNum)
      ? pObj.part
      : `${info.title} (${epId})`;
    const pageUrl = `https://www.bilibili.com/video/${info.bvid}/?p=${pNum}`;

    if (onlineOnly) {
      results.push({
        epId,
        title: partTitle,
        videoAbs: pageUrl,
        sourceUrl: pageUrl,
        segs: [],
        durationSec: Number(pObj.duration) || 0
      });
      continue;
    }

    console.log(`[bili] fetching ${epId}: ${partTitle}`);
    const mediaRaw = execFileSync(
      PYTHON_EXE,
      [BILI_FETCH_PY, "media", source, "--page", String(pNum), "--out-dir", outStoreDir],
      { encoding: "utf8" }
    );
    const mInfo = JSON.parse(mediaRaw.trim().split(/\r?\n/).pop());
    const videoAbs = mInfo.mp4;

    const srtPath = path.join(outStoreDir, `${epId}.srt`);
    try {
      execFileSync(PYTHON_EXE, [BILI_FETCH_PY, "subs", source, "--page", String(pNum), "--out", srtPath], { stdio: "ignore" });
    } catch (_) {}

    let segs = [];
    if (fs.existsSync(srtPath) && fs.statSync(srtPath).size > 20) {
      segs = parseSrtOrVtt(fs.readFileSync(srtPath, "utf8"));
    } else if (wantTranscribe && videoAbs && fs.existsSync(videoAbs)) {
      if (runWhisperTranscribe(videoAbs, srtPath, whisperModel, lang)) {
        segs = parseSrtOrVtt(fs.readFileSync(srtPath, "utf8"));
      }
    }

    results.push({
      epId,
      title: partTitle,
      videoAbs,
      sourceUrl: mInfo.url || pageUrl,
      segs,
      durationSec: Number(mInfo.duration) || Number(pObj.duration) || 0
    });
  }

  return { episodes: results, allRemotePages: allPages, courseDefaultTitle: info.title, canonicalUrl: info.url };
}

async function importYouTube({ source, epPrefix, wantTranscribe, whisperModel, lang, outStoreDir }) {
  fs.mkdirSync(outStoreDir, { recursive: true });
  const env = Object.assign({}, process.env, { PATH: `${TOOLS_DIR};${process.env.PATH || ""}` });
  console.log(`[yt-dlp] downloading video + subtitles into ${outStoreDir}...`);

  const ytdlpArgs = [
    "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best",
    "--merge-output-format", "mp4",
    "--write-subs", "--write-auto-subs",
    "--sub-langs", "zh-Hans,zh-CN,zh,en",
    "--convert-subs", "srt",
    "--write-info-json",
    "-o", path.join(outStoreDir, "%(playlist_index|01)02d_%(id)s.%(ext)s"),
    source
  ];
  execFileSync(YT_DLP, ytdlpArgs, { stdio: "inherit", env });

  const mp4Files = fs.readdirSync(outStoreDir)
    .filter((f) => f.toLowerCase().endsWith(".mp4"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  const results = [];
  let idx = 1;
  for (const mf of mp4Files) {
    const base = mf.replace(/\.mp4$/i, "");
    const videoAbs = path.join(outStoreDir, mf);
    const infoPath = path.join(outStoreDir, `${base}.info.json`);
    let title = base;
    let durationSec = 0;
    let sourceUrl = source;
    if (fs.existsSync(infoPath)) {
      const info = JSON.parse(fs.readFileSync(infoPath, "utf8"));
      title = info.title || base;
      durationSec = Number(info.duration) || 0;
      sourceUrl = info.webpage_url || source;
    }

    // Prefer zh srt, then en srt, then Whisper
    const allSrts = fs.readdirSync(outStoreDir).filter((f) => f.startsWith(base) && f.endsWith(".srt"));
    const pickedSrt = allSrts.find((f) => /\.zh/i.test(f)) || allSrts.find((f) => /\.en/i.test(f)) || allSrts[0];
    let segs = [];
    if (pickedSrt) {
      segs = parseSrtOrVtt(fs.readFileSync(path.join(outStoreDir, pickedSrt), "utf8"));
    } else if (wantTranscribe) {
      const wSrt = path.join(outStoreDir, `${base}.whisper.srt`);
      if (runWhisperTranscribe(videoAbs, wSrt, whisperModel, lang)) {
        segs = parseSrtOrVtt(fs.readFileSync(wSrt, "utf8"));
      }
    }

    const epId = mp4Files.length === 1 && epPrefix ? epPrefix : `E${String(idx++).padStart(2, "0")}`;
    results.push({ epId, title, videoAbs, sourceUrl, segs, durationSec });
  }
  return results;
}

async function importLocalMedia({ source, epPrefix, wantTranscribe, whisperModel, lang }) {
  const stat = fs.statSync(source);
  const files = stat.isDirectory()
    ? fs.readdirSync(source)
        .filter((f) => /\.(mp4|mkv|webm|mov)$/i.test(f))
        .sort((a, b) => a.localeCompare(b, "zh-CN", { numeric: true }))
        .map((f) => path.join(source, f))
    : [source];

  const results = [];
  let idx = 1;
  for (const videoAbs of files) {
    const dir = path.dirname(videoAbs);
    const ext = path.extname(videoAbs);
    const base = path.basename(videoAbs, ext);
    const epId = files.length === 1 && epPrefix ? epPrefix : `E${String(idx++).padStart(2, "0")}`;

    // Look for sibling .srt or .vtt
    const candidates = [
      path.join(dir, `${base}.srt`),
      path.join(dir, `${base}.zh.srt`),
      path.join(dir, `${base}.vtt`)
    ];
    let subFile = candidates.find((c) => fs.existsSync(c));
    let segs = [];
    if (subFile) {
      segs = parseSrtOrVtt(fs.readFileSync(subFile, "utf8"));
    } else if (wantTranscribe) {
      const genSrt = path.join(dir, `${base}.srt`);
      if (runWhisperTranscribe(videoAbs, genSrt, whisperModel, lang)) {
        segs = parseSrtOrVtt(fs.readFileSync(genSrt, "utf8"));
      }
    }
    results.push({ epId, title: base, videoAbs, sourceUrl: "", segs, durationSec: 0 });
  }
  return results;
}

async function main() {
  const args = parseArgs(process.argv);
  const vaultRoot = args.vault || DEFAULT_VAULT_ROOT;
  const courseId = args.course;
  const source = args.source;
  const courseTitle = args.title || courseId;
  const kind = args.kind === "skill" ? "skill" : "knowledge";
  const accent = args.accent || (kind === "skill" ? "amber" : "rose");
  const epPrefix = args.ep || "E01";
  const onlineOnly = Boolean(args.online);
  const pagesSpec = args.pages || (onlineOnly ? "all" : "1");
  const wantTranscribe = Boolean(args.transcribe);
  const whisperModel = typeof args.model === "string" ? args.model : "small";
  const lang = typeof args.lang === "string" ? args.lang : null;

  if (!courseId || !source) {
    console.error("Usage: node import_external_video.mjs --course <id> --title <title> --source <url|mp4|dir> [--online] [--pages 1|1-3|all] [--kind knowledge|skill] [--accent teal|amber|blue|rose] [--transcribe]");
    process.exit(1);
  }

  const outStoreDir = path.join(VIDEO_STORE_ROOT, courseId);
  let episodes = [];
  let allRemotePages = null;
  let canonicalUrl = fs.existsSync(source) ? "" : source;

  if (fs.existsSync(source)) {
    episodes = await importLocalMedia({ source: path.resolve(source), epPrefix, wantTranscribe, whisperModel, lang });
  } else if (isBilibili(source)) {
    const bRes = await importBilibili({ source, pagesSpec, onlineOnly, wantTranscribe, whisperModel, lang, outStoreDir });
    episodes = bRes.episodes;
    allRemotePages = bRes.allRemotePages;
    canonicalUrl = bRes.canonicalUrl || source;
  } else if (isYouTube(source)) {
    if (onlineOnly) {
      episodes = [{ epId: epPrefix, title: courseTitle, videoAbs: source, sourceUrl: source, segs: [], durationSec: 0 }];
    } else {
      episodes = await importYouTube({ source, epPrefix, wantTranscribe, whisperModel, lang, outStoreDir });
    }
  } else {
    console.error("Unsupported source (not a local file/dir, Bilibili URL/BV, or YouTube URL):", source);
    process.exit(1);
  }

  const summaries = [];
  for (const ep of episodes) {
    summaries.push(writeEpisodeFiles({ vaultRoot, courseId, ...ep }));
  }

  updateCourseOverview({
    vaultRoot,
    courseId,
    courseTitle,
    kind,
    accent,
    sourceUrl: canonicalUrl,
    allRemotePages
  });

  console.log(`Imported ${summaries.length} external episode(s) into ${path.join(vaultRoot, "01_Courses", courseId)}:`);
  console.log(JSON.stringify(summaries, null, 2));
}

main().catch((err) => {
  console.error("Import failed:", err.message || err);
  process.exit(1);
});
