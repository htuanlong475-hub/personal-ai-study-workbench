/**
 * Portable path and runtime discovery helpers for Study Workbench pipeline (Node ESM).
 */
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { execFileSync } from "child_process";

const __filename = fileURLToPath(import.meta.url);
export const PIPELINE_DIR = path.dirname(__filename);
export const WORKBENCH_ROOT = path.resolve(
  process.env.STUDY_WORKBENCH_ROOT || path.resolve(PIPELINE_DIR, "..")
);
export const VAULT_ROOT = path.resolve(
  process.env.STUDY_VAULT_ROOT || path.join(WORKBENCH_ROOT, "study-vault")
);
export const STUDIO_ROOT = path.resolve(
  process.env.STUDY_VIDEO_STUDIO_ROOT || path.join(WORKBENCH_ROOT, "study-video-studio")
);
export const TOOLS_DIR = path.resolve(
  process.env.STUDY_TOOLS_DIR || path.join(WORKBENCH_ROOT, "tools")
);
export const CACHE_ROOT = path.resolve(
  process.env.STUDY_CACHE_ROOT || path.join(WORKBENCH_ROOT, "video-cache")
);

export function resolvePythonExe() {
  const envPy = process.env.STUDY_PYTHON || process.env.PYTHON_EXE;
  if (envPy && fs.existsSync(envPy)) return envPy;

  const localWin = path.join(
    os.homedir(),
    "AppData",
    "Local",
    "Programs",
    "Python",
    "Python39",
    "python.exe"
  );
  const candidates = [
    path.join(WORKBENCH_ROOT, ".venv", process.platform === "win32" ? "Scripts\\python.exe" : "bin/python"),
    localWin,
    "python3",
    "python"
  ];
  for (const c of candidates) {
    if (c === "python" || c === "python3") {
      try {
        execFileSync(c, ["--version"], { stdio: "ignore" });
        return c;
      } catch (_) {}
    } else if (fs.existsSync(c)) {
      return c;
    }
  }
  return "python";
}

export function resolveBiliCookies() {
  const candidates = [
    process.env.BILI_COOKIES_FILE,
    path.join(TOOLS_DIR, "bili-cookies.txt"),
    path.join(VAULT_ROOT, ".workbench", "bili-cookies.txt"),
    path.join(WORKBENCH_ROOT, "bili-cookies.txt")
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}
