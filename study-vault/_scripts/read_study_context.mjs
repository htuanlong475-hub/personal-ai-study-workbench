#!/usr/bin/env node
/**
 * Read live-context.json, locate surrounding V11 transcript/director notes,
 * and optionally extract the current video frame via ffmpeg.
 *
 * Usage:
 *   node read_study_context.mjs              # text context only (fast)
 *   node read_study_context.mjs --frame      # also capture current PNG frame
 *   node read_study_context.mjs --sec 85 --frame
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execFileSync } from "child_process";

const DEFAULT_VAULT_ROOT = process.env.STUDY_VAULT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const wantFrame = args.includes("--frame");
const secIdx = args.indexOf("--sec");
const overrideSec = secIdx !== -1 ? Number(args[secIdx + 1]) : null;
const windowSec = 18;

const vaultRoot = DEFAULT_VAULT_ROOT;
const ctxFile = path.join(vaultRoot, ".workbench", "live-context.json");

if (!fs.existsSync(ctxFile)) {
  console.error("No live-context.json found.");
  process.exit(1);
}

const ctx = JSON.parse(fs.readFileSync(ctxFile, "utf8").replace(/^\uFEFF/, ""));
const sec = overrideSec !== null && !isNaN(overrideSec) ? overrideSec : (Number(ctx.currentTimeSec) || 0);

const result = {
  activeFile: ctx.activeFile,
  activeFileAbs: ctx.activeFileAbs,
  course: ctx.course,
  episodeId: ctx.episodeId,
  title: ctx.title,
  modality: ctx.modality,
  currentTimeSec: sec,
  currentTimeFormatted: ctx.currentTimeFormatted,
  videoPath: ctx.videoPath,
  v11Dir: ctx.v11Dir,
  updatedAt: ctx.updatedAt,
  surroundingShots: [],
  capturedFrame: null
};

// Locate V11 timeline shots around current timestamp
if (ctx.v11Dir) {
  const tlPath = path.join(ctx.v11Dir, "02_导演与时间轴", "timeline.json");
  if (fs.existsSync(tlPath)) {
    const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
    const bpm = Number(tl.bpm) || 120;
    const spb = 60 / bpm;
    let cur = 0;
    for (const sh of tl.shots || []) {
      const dur = ((Number(sh.beats) || 0) + (Number(sh.holdBeats) || 0)) * spb;
      const start = cur;
      const end = cur + dur;
      if (end >= sec - windowSec && start <= sec + windowSec) {
        result.surroundingShots.push({
          shotId: sh.shotId,
          startSec: Number(start.toFixed(1)),
          endSec: Number(end.toFixed(1)),
          isCurrent: sec >= start && sec <= end,
          cam: sh.cam,
          subtitleText: sh.subtitleText || sh.ttsText || "",
          emphasisWords: sh.emphasisWords || []
        });
      }
      cur = end;
    }
  }
}

// Frame lookup: prefer Obsidian canvas-captured current.jpg/current.png, fallback to ffmpeg
const liveFrameJpg = path.join(vaultRoot, ".workbench", "frames", "current.jpg");
const liveFramePng = path.join(vaultRoot, ".workbench", "frames", "current.png");
if (fs.existsSync(liveFrameJpg)) {
  result.capturedFrame = liveFrameJpg;
} else if (fs.existsSync(liveFramePng)) {
  result.capturedFrame = liveFramePng;
} else if (wantFrame && ctx.videoPath && fs.existsSync(ctx.videoPath)) {
  const framesDir = path.join(vaultRoot, ".workbench", "frames");
  fs.mkdirSync(framesDir, { recursive: true });
  const outPng = path.join(framesDir, `frame_${Math.floor(sec)}s.png`);
  try {
    execFileSync("ffmpeg", [
      "-y",
      "-ss", String(sec),
      "-i", ctx.videoPath,
      "-frames:v", "1",
      "-update", "1",
      outPng
    ], { stdio: "ignore" });
    result.capturedFrame = outPng;
  } catch (e) {
    result.frameError = e.message;
  }
}

console.log(JSON.stringify(result, null, 2));
