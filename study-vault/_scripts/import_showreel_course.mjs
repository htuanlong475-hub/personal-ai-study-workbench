#!/usr/bin/env node
/**
 * Import motion-showreel multi-chapter video lessons (e.g. cos-blender L01-L03)
 * into d:\agent\study-vault with exact clickable timestamps + AI Companion timeline.json.
 */
import fs from "fs";
import path from "path";

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

const vaultRoot = "d:\\agent\\study-vault";
const courseId = "cos-blender";
const courseTitle = "Cos 后期 Blender 速成三课（零建模搭台·打光·分层导PS）";
const courseDir = path.join(vaultRoot, "01_Courses", courseId);
const deliveryDir = "D:\\agent\\motion-projects\\交付-三课";

fs.mkdirSync(courseDir, { recursive: true });

// Copy overview image if present
const overviewImg = path.join(deliveryDir, "三课总览.png");
if (fs.existsSync(overviewImg)) {
  fs.copyFileSync(overviewImg, path.join(courseDir, "三课总览.png"));
}

const lessons = [
  {
    epId: "L01",
    title: "搭台与透视（AI 模型导入 · 前后景分层 · 纸片人对齐焦距景深）",
    videoFile: "L01 搭台与透视（9分49秒）.mp4",
    projectDir: "D:\\agent\\motion-projects\\cos-blender-l01"
  },
  {
    epId: "L02",
    title: "去塑料与打光（三节点材质去塑料感 · 实拍布光匹配）",
    videoFile: "L02 去塑料与打光（6分07秒）.mp4",
    projectDir: "D:\\agent\\motion-projects\\cos-blender-l02"
  },
  {
    epId: "L03",
    title: "真假影与分层导PS（真实倒影 · 阴影捕获 · 多通道分层导出 PS）",
    videoFile: "L03 真假影与分层导PS（4分48秒）.mp4",
    projectDir: "D:\\agent\\motion-projects\\cos-blender-l03"
  }
];

const summaryRows = [];

for (const lesson of lessons) {
  const videoAbs = path.join(deliveryDir, lesson.videoFile);
  const chaptersPath = path.join(lesson.projectDir, "chapters.json");
  const chaptersCfg = fs.existsSync(chaptersPath)
    ? JSON.parse(fs.readFileSync(chaptersPath, "utf8"))
    : { duration: 0, chapters: [] };

  let offsetSec = 0;
  const mdLines = [];
  const timelineShots = [];
  let prevEnd = 0;

  for (const ch of chaptersCfg.chapters || []) {
    const chId = ch.id;
    const chDur = Number(ch.duration) || 0;
    const narrPath = path.join(lesson.projectDir, ch.project, "audio", "narration.json");
    mdLines.push(`\n### ${chId.toUpperCase()}（${fmtSec(offsetSec)} 起）\n`);

    if (fs.existsSync(narrPath)) {
      const narr = JSON.parse(fs.readFileSync(narrPath, "utf8"));
      for (const seg of narr.segments || []) {
        const absStart = offsetSec + (Number(seg.start) || 0);
        const absEnd = offsetSec + (Number(seg.end) || 0);
        const text = (seg.text || "").replace(/\r?\n/g, " ").trim();
        if (absStart > prevEnd + 0.05) {
          timelineShots.push({
            shotId: `${chId}_gap`,
            beats: Number((absStart - prevEnd).toFixed(2)),
            holdBeats: 0,
            subtitleText: ""
          });
        }
        timelineShots.push({
          shotId: `${chId}_${seg.id}`,
          beats: Number(Math.max(0.1, absEnd - absStart).toFixed(2)),
          holdBeats: 0,
          subtitleText: text
        });
        prevEnd = absEnd;
        if (text) {
          mdLines.push(`- [${fmtSec(absStart)}] **${seg.id}** ${text}`);
        }
      }
    }
    offsetSec += chDur;
  }

  const totalSec = Number(chaptersCfg.duration) || offsetSec;
  const durStr = fmtSec(totalSec);

  // Write compatible timeline.json so Study Workbench Bridge AI Companion reads exact ±22s shots
  const metaDir = path.join(courseDir, ".meta", lesson.epId, "02_导演与时间轴");
  fs.mkdirSync(metaDir, { recursive: true });
  fs.writeFileSync(
    path.join(metaDir, "timeline.json"),
    JSON.stringify({
      episodeId: lesson.epId,
      title: lesson.title,
      bpm: 60,
      totalSec,
      shots: timelineShots
    }, null, 2),
    "utf8"
  );

  const v11CompatDir = path.join(courseDir, ".meta", lesson.epId).replace(/\\/g, "/");
  const md = [
    "---",
    "type: episode",
    `course: ${courseId}`,
    `episode_id: ${lesson.epId}`,
    `title: "${lesson.title}"`,
    "modality: video",
    "status: todo",
    "stage: 1",
    `duration: "${durStr}"`,
    `video_path: "${videoAbs.replace(/\\/g, "/")}"`,
    `v11_dir: "${v11CompatDir}"`,
    "last_studied:",
    "blindspots: []",
    "practice_task: \"\"",
    "practice_done: false",
    "tags:",
    "  - study/video",
    `  - course/${courseId}`,
    "---",
    "",
    `# ${lesson.epId} · ${lesson.title}`,
    "",
    `> 返回 [[00_课程总览]] ｜ 时长约 \`${durStr}\` ｜ 点击下方口播稿中的 \`[MM:SS]\` 可直接跳帧播放`,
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
    "> 在右侧对 AI 说：「讲透刚才这一步操作」「出 3 道实操防坑自测」「把刚才聊的重点写入本页笔记」。",
    "",
    "---",
    "",
    "## 📖 完整口播稿与可点击时间轴",
    ...mdLines,
    ""
  ].join("\n");

  fs.writeFileSync(path.join(courseDir, `${lesson.epId}.md`), md, "utf8");
  summaryRows.push({ epId: lesson.epId, title: lesson.title, durStr, hasVideo: fs.existsSync(videoAbs), segCount: timelineShots.filter(s => s.subtitleText).length });
}

// Write course overview
const indexMd = [
  "---",
  "type: course",
  `course: ${courseId}`,
  `title: "${courseTitle}"`,
  "modality: video",
  "kind: skill",
  "accent: amber",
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
  fs.existsSync(path.join(courseDir, "三课总览.png")) ? "![[三课总览.png]]\n" : "",
  "## 📺 课程列表",
  "",
  "| 课号 | 标题 | 时长 | 口播条数 | 视频状态 |",
  "|---|---|---|---|:---:|",
  ...summaryRows.map(
    (r) => `| [[${r.epId}]] | ${r.title} | ${r.durStr} | ${r.segCount} 句 | ${r.hasVideo ? "✅ 已关联" : "⚠️ 缺 MP4"} |`
  ),
  ""
].join("\n");

fs.writeFileSync(path.join(courseDir, "00_课程总览.md"), indexMd, "utf8");
console.log("Imported cos-blender:", JSON.stringify(summaryRows, null, 2));
