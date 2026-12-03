const { Plugin, ItemView, Modal, PluginSettingTab, Setting, Notice, Platform, MarkdownRenderer, MarkdownRenderChild } = require("obsidian");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawn } = require("child_process");

const VIEW_TYPE_COMPANION = "study-companion-view";
const BILI_PARTITION = "persist:study-bili";
const BILI_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const DEFAULT_SETTINGS = {
  apiBaseUrl: "",
  apiKey: "",
  model: "",
  envFallbackPath: "",
  skillsDir: "",
  workspaceRoot: ""
};

function deriveWorkspaceRoot(vaultBase) {
  if (process.env.STUDY_WORKBENCH_ROOT && fs.existsSync(process.env.STUDY_WORKBENCH_ROOT)) {
    return path.resolve(process.env.STUDY_WORKBENCH_ROOT);
  }
  if (vaultBase) return path.resolve(vaultBase, "..");
  return process.cwd();
}

function resolveBiliCookiesPath(workspaceRoot, vaultBase) {
  const candidates = [
    process.env.BILI_COOKIES_FILE,
    workspaceRoot ? path.join(workspaceRoot, "tools", "bili-cookies.txt") : null,
    vaultBase ? path.join(vaultBase, ".workbench", "bili-cookies.txt") : null
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || (workspaceRoot ? path.join(workspaceRoot, "tools", "bili-cookies.txt") : "");
}

function resolveTranscribePath(workspaceRoot) {
  return workspaceRoot ? path.join(workspaceRoot, "tools", "transcribe.py") : "";
}

function resolveVideoCacheDir(workspaceRoot) {
  if (process.env.STUDY_CACHE_ROOT) return path.join(process.env.STUDY_CACHE_ROOT, "study-imports");
  return path.join(workspaceRoot || process.cwd(), "video-cache", "study-imports");
}

function resolveNodeExe(workspaceRoot) {
  const candidates = [
    process.env.STUDY_NODE,
    process.env.NODE_EXE,
    workspaceRoot ? path.join(workspaceRoot, "nodejs", "node.exe") : null,
    path.join(os.homedir(), "AppData", "Local", "Programs", "nodejs", "node.exe"),
    "C:\\Program Files\\nodejs\\node.exe",
    "/usr/local/bin/node",
    "/opt/homebrew/bin/node"
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return "node";
}

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function lastNDays(n = 7) {
  const out = [];
  const now = new Date();
  const pad = (v) => String(v).padStart(2, "0");
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }
  return out;
}

function normalizeStatus(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "mastered" || s === "done" || s === "completed") return "mastered";
  if (s === "practice") return "practice";
  if (s === "watching" || s === "learning" || s === "in_progress") return "watching";
  return "todo";
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

function parseTimeToSec(str) {
  const parts = str.trim().split(":").map(Number);
  if (parts.some(isNaN)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function buildOnlineEmbedInfo(rawUrl) {
  const url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return null;
  const bvM = url.match(/(BV[0-9A-Za-z]{10})/);
  if (bvM && /bilibili\.com|b23\.tv/i.test(url)) {
    const pM = url.match(/[?&]p=(\d+)/i);
    const page = pM ? Number(pM[1]) : 1;
    const bvid = bvM[1];
    return {
      provider: "bilibili",
      bvid,
      page,
      watchUrl: `https://www.bilibili.com/video/${bvid}/?p=${page}`,
      embedUrl: `https://player.bilibili.com/player.html?bvid=${bvid}&page=${page}&high_quality=1&danmaku=0&autoplay=0`,
      originalUrl: url
    };
  }
  const ytM = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
  if (ytM) {
    return {
      provider: "youtube",
      videoId: ytM[1],
      embedUrl: `https://www.youtube.com/embed/${ytM[1]}?rel=0`,
      originalUrl: url
    };
  }
  return { provider: "web", embedUrl: url, originalUrl: url };
}

function resolvePythonExe(workspaceRoot) {
  const candidates = [
    process.env.STUDY_PYTHON,
    process.env.PYTHON_EXE,
    workspaceRoot ? path.join(workspaceRoot, ".venv", process.platform === "win32" ? "Scripts\\python.exe" : "bin/python") : null,
    path.join(os.homedir(), "AppData", "Local", "Programs", "Python", "Python39", "python.exe"),
    path.join(os.homedir(), "AppData", "Local", "Programs", "Python", "Python311", "python.exe"),
    path.join(os.homedir(), "AppData", "Local", "Programs", "Python", "Python312", "python.exe"),
    "python3",
    "python"
  ].filter(Boolean);
  for (const c of candidates) {
    if (c === "python" || c === "python3" || fs.existsSync(c)) return c;
  }
  return "python";
}

function parseBiliCookiesFile(cookiePath) {
  const cookies = [];
  try {
    if (!cookiePath || !fs.existsSync(cookiePath)) return cookies;
    const raw = fs.readFileSync(cookiePath, "utf8").replace(/^\uFEFF/, "");
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    for (const ln of lines) {
      const tabCols = ln.split("\t");
      if (tabCols.length >= 7) {
        const domain = tabCols[0].trim();
        const cPath = tabCols[2].trim() || "/";
        const secure = tabCols[3].trim().toUpperCase() === "TRUE";
        const name = tabCols[5].trim();
        const value = tabCols[6].trim();
        if (name && value && /bilibili\.com/i.test(domain)) {
          cookies.push({ name, value, domain: domain.startsWith(".") ? domain : ".bilibili.com", path: cPath, secure });
        }
        continue;
      }
      if (ln.includes("=")) {
        for (const seg of ln.split(";")) {
          const eq = seg.indexOf("=");
          if (eq <= 0) continue;
          const name = seg.slice(0, eq).trim();
          const value = seg.slice(eq + 1).trim();
          if (name && value) {
            cookies.push({ name, value, domain: ".bilibili.com", path: "/", secure: true });
          }
        }
      } else {
        // Raw SESSDATA value pasted directly
        cookies.push({ name: "SESSDATA", value: ln, domain: ".bilibili.com", path: "/", secure: true });
      }
    }
  } catch (_) {}
  return cookies;
}

function parseSrtText(raw) {
  const text = String(raw || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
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
    const body = lines.slice(tsIdx + 1).join(" ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!body) continue;
    if (segs.length && segs[segs.length - 1].text === body) {
      segs[segs.length - 1].end = end;
      continue;
    }
    segs.push({ id: `S${String(idx++).padStart(3, "0")}`, start, end, text: body });
  }
  return segs;
}

function buildTimelineShotsFromSegs(segs) {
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

function hasSubtitleShots(v11Dir) {
  if (!v11Dir) return false;
  try {
    const tlPath = path.join(v11Dir, "02_导演与时间轴", "timeline.json");
    if (!fs.existsSync(tlPath)) return false;
    const tl = JSON.parse(fs.readFileSync(tlPath, "utf8").replace(/^\uFEFF/, ""));
    return Array.isArray(tl.shots) && tl.shots.some((sh) => String(sh.subtitleText || sh.ttsText || "").trim().length > 0);
  } catch (_) {
    return false;
  }
}

function toLocalMediaUrl(absPath) {
  const normalized = absPath.trim().replace(/^["']|["']$/g, "").replace(/\\/g, "/");
  const segments = normalized.split("/").map((seg, idx) => {
    if (idx === 0 && /^[A-Za-z]:$/.test(seg)) return seg;
    return encodeURIComponent(seg);
  });
  const prefix = (Platform && Platform.resourcePathPrefix) ? Platform.resourcePathPrefix : "app://local/";
  return prefix + segments.join("/");
}

function parseEnvFile(envPath) {
  const out = {};
  try {
    if (!envPath || !fs.existsSync(envPath)) return out;
    const raw = fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
    }
  } catch (_) {}
  return out;
}

function getSurroundingShots(v11Dir, sec, windowSec = 22) {
  if (!v11Dir) return [];
  try {
    const tlPath = path.join(v11Dir, "02_导演与时间轴", "timeline.json");
    if (!fs.existsSync(tlPath)) return [];
    const tl = JSON.parse(fs.readFileSync(tlPath, "utf8").replace(/^\uFEFF/, ""));
    const bpm = Number(tl.bpm) || 120;
    const spb = 60 / bpm;
    let cur = 0;
    const res = [];
    for (const sh of tl.shots || []) {
      const dur = ((Number(sh.beats) || 0) + (Number(sh.holdBeats) || 0)) * spb;
      const start = cur;
      const end = cur + dur;
      if (end >= sec - windowSec && start <= sec + windowSec) {
        const text = (sh.subtitleText || sh.ttsText || "").trim();
        if (text) {
          res.push({
            shotId: sh.shotId,
            timeRange: `${formatTime(start)}-${formatTime(end)}`,
            isCurrent: sec >= start && sec <= end,
            text,
            emphasis: sh.emphasisWords || []
          });
        }
      }
      cur = end;
    }
    return res;
  } catch (_) {
    return [];
  }
}

const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "read_local_file",
      description: "Read a text/markdown/json file from the user's local study workspace (d:\\agent).",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Absolute file path under d:\\agent" },
          max_chars: { type: "number", description: "Optional max characters to return (default 6000)" }
        },
        required: ["file_path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "list_local_dir",
      description: "List files and subdirectories in a local study directory under d:\\agent.",
      parameters: {
        type: "object",
        properties: {
          dir_path: { type: "string", description: "Absolute directory path under d:\\agent" }
        },
        required: ["dir_path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "append_to_active_note",
      description: "Append concise study notes, Q&A takeaways, or quiz summaries into the currently open Obsidian note under the AI companion section.",
      parameters: {
        type: "object",
        properties: {
          markdown: { type: "string", description: "Clean Markdown content to append" }
        },
        required: ["markdown"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_note_progress",
      description: "Update the YAML frontmatter status and last_studied of the active Obsidian study note.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["todo", "watching", "practice", "mastered"], description: "New learning status" },
          last_studied: { type: "string", description: "Date YYYY-MM-DD (defaults to today)" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "save_lesson_closure",
      description: "Save the 3-minute lesson closure result into a study note's YAML frontmatter and optional summary section. Cap blindspots at 1-2 genuine sticking points; use practice_task for hands-on skill lessons.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Vault-relative path (optional; defaults to currently active note)" },
          status: { type: "string", enum: ["watching", "practice", "mastered"], description: "Lesson status after closure" },
          blindspots: {
            type: "array",
            items: { type: "string" },
            description: "At most 2 genuine sticking points/blindspots from this lesson (empty array if none)"
          },
          practice_task: { type: "string", description: "Single 5-15 min concrete hands-on task for skill courses (empty string if not applicable)" },
          summary_markdown: { type: "string", description: "Optional concise 3-sentence takeaway markdown to append to the note" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "resolve_blindspot",
      description: "Mark a blindspot as resolved and remove it from the specified note's YAML blindspots list. If all blindspots are cleared and no unfinished practice_task remains, automatically promotes the note to mastered.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Vault-relative path of the note containing the blindspot (e.g. 01_Courses/bio-ch04/Ch04-E01.md)" },
          blindspot_text: { type: "string", description: "The blindspot text (or key phrase) to remove" }
        },
        required: ["file_path", "blindspot_text"]
      }
    }
  }
];

/* ==================== RIGHT SIDEBAR: AI COMPANION VIEW ==================== */
class StudyCompanionView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.messages = [];
    this.isBusy = false;
    this.activeAbortController = null;
    this.activeWaitTimer = null;
    this.includeFrame = false;
    this.dismissedWarmupCourse = null;
  }

  getViewType() { return VIEW_TYPE_COMPANION; }
  getDisplayText() { return "AI 伴读助教"; }
  getIcon() { return "graduation-cap"; }

  abortActiveRequest(silent = false) {
    if (this.activeWaitTimer) {
      clearInterval(this.activeWaitTimer);
      this.activeWaitTimer = null;
    }
    if (this.activeAbortController) {
      try { this.activeAbortController.abort(); } catch (_) {}
      this.activeAbortController = null;
      if (!silent) new Notice("已中止当前 AI 生成");
    }
    if (this.isBusy) {
      this.isBusy = false;
      this.updateSendButtonState();
    }
  }

  updateSendButtonState() {
    if (!this.sendBtn) return;
    if (this.isBusy) {
      this.sendBtn.disabled = false;
      this.sendBtn.addClass("swb-send-btn-stop");
      this.sendBtn.setText("⏹ 停止");
      this.sendBtn.setAttr("title", "点击中止当前生成并解锁输入框");
    } else {
      this.sendBtn.disabled = false;
      this.sendBtn.removeClass("swb-send-btn-stop");
      this.sendBtn.setText("发送");
      this.sendBtn.setAttr("title", "发送消息 (Enter)");
    }
  }

  async onOpen() {
    const root = this.containerEl.children[1];
    root.empty();
    root.addClass("swb-chat-root");

    // Header
    const header = root.createDiv({ cls: "swb-chat-header" });
    this.ctxPill = header.createDiv({ cls: "swb-ctx-pill", text: "📖 等待打开课程..." });
    const btnClear = header.createEl("button", { cls: "swb-icon-btn", text: "清空" });
    btnClear.addEventListener("click", () => {
      this.abortActiveRequest(true);
      this.messages = [];
      this.renderMessages();
      new Notice("已清空本次伴读对话");
    });

    // Optional Pre-Episode 30s Warmup Banner
    this.warmupBannerEl = root.createDiv({ cls: "swb-warmup-banner swb-hidden" });

    // Quick actions (5 concise chips including Lesson Closure)
    const quickBar = root.createDiv({ cls: "swb-quick-bar" });
    const quickActions = [
      { label: "💡 讲透这段", cls: "", handler: () => this.sendMessage("结合我当前正在看的内容/视频时间点，用大白话+反例帮我讲透刚才这一段的核心机制。") },
      { label: "📝 随堂自测", cls: "", handler: () => this.sendMessage("基于我当前正在学的这集/这节内容，给我出 2-3 道短小的随堂自测题（概念辨析/机制/应用），等我回答后再批改。") },
      { label: "🔗 概念扩展", cls: "", handler: () => this.sendMessage("帮我查一下本章概念卡或本地旧笔记，看看刚才这段和哪些知识点有关联，做个简洁扩展。") },
      { label: "✍️ 写入笔记", cls: "", handler: () => this.sendMessage("把我们刚才讨论的核心要点整理成简洁 Markdown（带时间戳），直接写入我当前打开的 Obsidian 笔记。") },
      { label: "🏁 本课收尾", cls: "swb-quick-chip-accent", handler: () => this.startLessonClosure() }
    ];
    for (const qa of quickActions) {
      const b = quickBar.createEl("button", { cls: `swb-quick-chip ${qa.cls}`.trim(), text: qa.label });
      b.addEventListener("click", qa.handler);
    }

    // Message list
    this.messagesEl = root.createDiv({ cls: "swb-chat-messages" });
    this.renderWelcome();

    // User Self-Grading Bar (判分权归用户)
    this.gradeBarEl = root.createDiv({ cls: "swb-grade-bar" });
    this.renderGradeBar();

    // Footer / Input
    const footer = root.createDiv({ cls: "swb-chat-footer" });
    const optRow = footer.createDiv({ cls: "swb-chat-opts" });
    const frameLabel = optRow.createEl("label", { cls: "swb-check-label" });
    this.frameCheckbox = frameLabel.createEl("input", { attr: { type: "checkbox" } });
    this.frameCheckbox.addEventListener("change", () => {
      this.includeFrame = this.frameCheckbox.checked;
    });
    frameLabel.appendText(" 附带当前视频画面");

    this.modelTagEl = optRow.createSpan({ cls: "swb-model-tag", text: "" });
    this.refreshModelTag();

    const inputRow = footer.createDiv({ cls: "swb-input-row" });
    this.inputEl = inputRow.createEl("textarea", {
      cls: "swb-chat-input",
      attr: { rows: "2", placeholder: "输入问题、追问或指令（Enter 发送，Shift+Enter 换行）..." }
    });
    this.inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (this.isBusy) {
          new Notice("AI 正在回复中，可点右侧「⏹ 停止」中止后再发送");
          return;
        }
        this.handleSendClick();
      }
    });

    this.sendBtn = inputRow.createEl("button", { cls: "swb-send-btn", text: "发送" });
    this.sendBtn.addEventListener("click", () => {
      if (this.isBusy) {
        this.abortActiveRequest(false);
        return;
      }
      this.handleSendClick();
    });

    this.refreshContextPill();
    this.refreshWarmupBanner();
  }

  async onClose() {
    this.abortActiveRequest(true);
  }

  refreshModelTag() {
    if (!this.modelTagEl) return;
    const cfg = this.plugin.getResolvedLLMConfig();
    this.modelTagEl.setText(cfg.model || "未设模型");
  }

  refreshContextPill() {
    if (!this.ctxPill) return;
    const ctx = this.plugin.getLiveContext();
    if (!ctx || !ctx.activeFile) {
      this.ctxPill.setText("📖 未打开课程页");
    } else if (ctx.modality === "video") {
      this.ctxPill.setText(`🎬 ${ctx.episodeId || ctx.title} · ${ctx.currentTimeFormatted || "00:00"}`);
    } else {
      this.ctxPill.setText(`📖 ${ctx.episodeId || ctx.title}`);
    }
    this.renderGradeBar();
    this.refreshModelTag();
  }

  renderGradeBar() {
    if (!this.gradeBarEl) return;
    this.gradeBarEl.empty();
    const file = this.app.workspace.getActiveFile();
    const fm = file ? this.plugin.getFrontmatter(file) : null;
    if (!file || !fm || (fm.type !== "episode" && fm.type !== "lesson")) {
      this.gradeBarEl.addClass("swb-hidden");
      return;
    }
    this.gradeBarEl.removeClass("swb-hidden");
    const cur = normalizeStatus(fm.status);
    this.gradeBarEl.createSpan({ cls: "swb-grade-label", text: "本课判分：" });
    const btns = [
      { key: "mastered", text: "🟢 稳了" },
      { key: "practice", text: "🟡 待转化" },
      { key: "watching", text: "🔵 在学" }
    ];
    for (const b of btns) {
      const el = this.gradeBarEl.createEl("button", {
        cls: `swb-grade-btn ${cur === b.key ? "is-active" : ""}`,
        text: b.text
      });
      el.addEventListener("click", async () => {
        await this.plugin.updateNoteProgressByFile(file, b.key, todayStr());
        new Notice(`已将「${fm.episode_id || fm.lesson_id || file.basename}」判分为：${b.text}`);
        this.renderGradeBar();
      });
    }
  }

  refreshWarmupBanner() {
    if (!this.warmupBannerEl) return;
    const file = this.app.workspace.getActiveFile();
    const fm = file ? this.plugin.getFrontmatter(file) : null;
    if (!file || !fm || !fm.course || (fm.type !== "episode" && fm.type !== "lesson")) {
      this.warmupBannerEl.addClass("swb-hidden");
      return;
    }
    if (this.dismissedWarmupCourse === `${fm.course}:${file.path}`) {
      this.warmupBannerEl.addClass("swb-hidden");
      return;
    }
    const vaultData = this.plugin.scanStudyVault();
    const prevBlindspot = vaultData.blindspots.find(
      (b) => b.courseId === fm.course && b.filePath !== file.path
    );
    if (!prevBlindspot) {
      this.warmupBannerEl.addClass("swb-hidden");
      return;
    }
    this.warmupBannerEl.empty();
    this.warmupBannerEl.removeClass("swb-hidden");
    const txt = this.warmupBannerEl.createDiv({ cls: "swb-warmup-text" });
    txt.setText(`💡 开播前 30 秒热身（${prevBlindspot.episodeId} 盲点）：${prevBlindspot.text}`);
    const acts = this.warmupBannerEl.createDiv({ cls: "swb-warmup-actions" });
    const btnQuiz = acts.createEl("button", { cls: "swb-mini-btn swb-mini-primary", text: "考我" });
    btnQuiz.addEventListener("click", () => {
      this.dismissedWarmupCourse = `${fm.course}:${file.path}`;
      this.warmupBannerEl.addClass("swb-hidden");
      this.triggerBlindspotQuiz(prevBlindspot);
    });
    const btnSkip = acts.createEl("button", { cls: "swb-mini-btn", text: "跳过" });
    btnSkip.addEventListener("click", () => {
      this.dismissedWarmupCourse = `${fm.course}:${file.path}`;
      this.warmupBannerEl.addClass("swb-hidden");
    });
  }

  startLessonClosure() {
    const file = this.app.workspace.getActiveFile();
    const fm = file ? this.plugin.getFrontmatter(file) : {};
    const vaultData = this.plugin.scanStudyVault();
    const courseObj = vaultData.allCourses.find((c) => c.id === fm.course);
    const kind = (courseObj && courseObj.kind) || (fm.modality === "text" ? "skill" : "knowledge");

    const prompt = kind === "skill"
      ? "我刚学完这节实操课，请帮我做【3 分钟本课收尾】：\n1. 先出 2 道极简排错/防坑检验题（我口语简答就行）；\n2. 给出 1 个 5–15 分钟就能亲手做完的最小动手验收任务；\n3. 等我回复后，请调用 save_lesson_closure 工具把 3 句话速记、≤1 条防坑盲点（如有）和这个最小动手任务写入本页，状态设为 practice（或按我要求设为 mastered）。"
      : "我刚学完这集知识课，请帮我做【3 分钟本课收尾】：\n1. 先出 2 道精准检验题（1 道机制因果 + 1 道易混辨析，我口语简答即可）；\n2. 等我答完后直接指出哪儿通了、哪儿卡了；\n3. 帮我调用 save_lesson_closure 工具把 3 句话速记和「真卡住的 0–2 条盲点（宁缺毋滥，听懂的不写）」写入当前笔记 YAML。";
    this.sendMessage(prompt);
  }

  triggerBlindspotQuiz(item) {
    const prompt = [
      `请针对我在「${item.courseTitle} · ${item.episodeId}」留下的这条盲点，做一次 1 分钟变式热身抽考：`,
      `> 盲点：${item.text}`,
      `> 所在笔记：${item.filePath}`,
      "",
      "要求：",
      "1. 换一个新场景/新角度出 1 道短小检验题（不要照抄原句），等我回答；",
      "2. 我答完后：如果确实理解通了，直接调用 resolve_blindspot 工具把这条盲点从该笔记划掉；如果还有点虚，30 秒讲透关键判据即可，保留在盲点池里。"
    ].join("\n");
    this.sendMessage(prompt);
  }

  renderWelcome() {
    this.messagesEl.empty();
    const w = this.messagesEl.createDiv({ cls: "swb-welcome" });
    w.createEl("div", { cls: "swb-welcome-title", text: "🎓 AI 伴读助教已就绪" });
    w.createEl("div", {
      cls: "swb-welcome-desc",
      text: "我会实时读取当前视频时间点、V11/口播字幕、本地学习数据与 skills。看完一集点「🏁 本课收尾」，3 分钟完成检验、提炼盲点/实操任务并自动同步到首页驾驶舱。"
    });
  }

  renderMessages() {
    this.messagesEl.empty();
    if (!this.messages.length) {
      this.renderWelcome();
      return;
    }
    for (const msg of this.messages) {
      if (msg.role === "tool") continue;
      const bubble = this.messagesEl.createDiv({ cls: `swb-msg swb-msg-${msg.role}` });
      if (msg.toolLogs && msg.toolLogs.length) {
        const logs = bubble.createDiv({ cls: "swb-tool-logs" });
        for (const t of msg.toolLogs) {
          logs.createDiv({ cls: "swb-tool-badge", text: t });
        }
      }
      const body = bubble.createDiv({ cls: "swb-msg-body" });
      if (msg.role === "assistant") {
        MarkdownRenderer.render(this.app, msg.displayContent || msg.content || "", body, "", this);
        const actions = bubble.createDiv({ cls: "swb-msg-actions" });
        const saveBtn = actions.createEl("button", { cls: "swb-mini-btn", text: "📥 写入当前笔记" });
        saveBtn.addEventListener("click", async () => {
          const ok = await this.plugin.appendToActiveNote(msg.displayContent || msg.content || "");
          if (ok) new Notice("已写入当前笔记的「AI 伴读与随堂自测」区");
        });
      } else {
        body.setText(msg.displayContent || msg.content || "");
      }
    }
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  updateLastAssistantBubbleText(text) {
    if (!this.messagesEl) return;
    const bubbles = this.messagesEl.querySelectorAll(".swb-msg-assistant .swb-msg-body");
    const lastBody = bubbles.length ? bubbles[bubbles.length - 1] : null;
    if (!lastBody) {
      this.renderMessages();
      return;
    }
    lastBody.empty();
    MarkdownRenderer.render(this.app, text || "", lastBody, "", this);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  handleSendClick() {
    const text = (this.inputEl.value || "").trim();
    if (!text) return;
    this.inputEl.value = "";
    this.sendMessage(text);
  }

  buildSystemPrompt() {
    const ctx = this.plugin.getLiveContext();
    let skillText = "";
    try {
      const sp = path.join(this.plugin.settings.skillsDir, "study-companion", "SKILL.md");
      if (fs.existsSync(sp)) skillText = fs.readFileSync(sp, "utf8").slice(0, 3500);
    } catch (_) {}

    let availableSkills = [];
    try {
      if (fs.existsSync(this.plugin.settings.skillsDir)) {
        availableSkills = fs.readdirSync(this.plugin.settings.skillsDir, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .slice(0, 50);
      }
    } catch (_) {}

    let ctxBlock = "当前未打开特定课程笔记。";
    if (ctx && ctx.activeFile) {
      const lines = [
        `- 当前笔记: ${ctx.activeFile} (绝对路径: ${ctx.activeFileAbs || ""})`,
        `- 课程: ${ctx.course || "未知"} | 剧集/课节: ${ctx.episodeId || ""} ${ctx.title || ""}`,
        `- 形态: ${ctx.modality || "text"}`
      ];
      const sel = (this.pendingSelectionText || "").trim();
      const appendSelectionContext = () => {
        if (!sel) return;
        lines.push(`- 用户刚划选的原文片段:\n> ${sel}`);
        if (ctx.activeFileAbs && fs.existsSync(ctx.activeFileAbs)) {
          try {
            const fullText = fs.readFileSync(ctx.activeFileAbs, "utf8");
            let pos = fullText.indexOf(sel.slice(0, 40));
            if (pos === -1 && sel.length > 12) pos = fullText.indexOf(sel.slice(0, 16));
            const start = pos !== -1 ? Math.max(0, pos - 1500) : 0;
            const end = pos !== -1 ? Math.min(fullText.length, pos + sel.length + 1500) : Math.min(fullText.length, 4000);
            lines.push(`- 划选位置前后上下文:\n${fullText.slice(start, end)}`);
          } catch (_) {}
        }
      };
      if (ctx.modality === "video") {
        lines.push(`- 视频路径: ${ctx.videoPath || ""}`);
        lines.push(`- 当前播放时间: ${ctx.currentTimeFormatted || "00:00"} (${ctx.currentTimeSec || 0}s / ${ctx.durationSec || 0}s)`);
        const shots = getSurroundingShots(ctx.v11Dir, Number(ctx.currentTimeSec) || 0, 22);
        if (shots.length) {
          lines.push("- 当前时间点前后分镜/口播字幕:");
          for (const sh of shots) {
            lines.push(`  ${sh.isCurrent ? "👉 [当前] " : "   "}[${sh.timeRange}] ${sh.shotId}: ${sh.text}`);
          }
        }
        if (ctx.v11Dir) {
          lines.push(`- 时间轴/V11目录: ${ctx.v11Dir}`);
          try {
            const scriptJsonPath = path.join(ctx.v11Dir, "01_文稿", "04_script.json");
            if (fs.existsSync(scriptJsonPath)) {
              const sData = JSON.parse(fs.readFileSync(scriptJsonPath, "utf8").replace(/^\uFEFF/, ""));
              if (Array.isArray(sData.terms) && sData.terms.length) {
                lines.push("- 本集新术语速查:");
                for (const t of sData.terms.slice(0, 12)) {
                  lines.push(`  * ${t.fullName || t.term}${t.term && t.fullName && t.term !== t.fullName ? ` (${t.term})` : ""}: ${t.gloss || ""}`);
                }
              }
              if (sData.closureSeeds && typeof sData.closureSeeds === "object") {
                const cs = sData.closureSeeds;
                lines.push("- 本集预置收尾题种（供「本课收尾」或「随堂自测」优先采用，出题时绝不提前剧透参考要点）:");
                if (Array.isArray(cs.checkQuestions)) {
                  for (const q of cs.checkQuestions.slice(0, 3)) {
                    lines.push(`  * [${q.type || "检验"}] 题: ${q.q || ""} ｜ 参考要点: ${q.keyPoint || ""}`);
                  }
                }
                if (Array.isArray(cs.commonBlindspots) && cs.commonBlindspots.length) {
                  lines.push(`  * 高频易错盲点预警: ${cs.commonBlindspots.slice(0, 2).join("；")}`);
                }
                if (cs.practiceTask) {
                  lines.push(`  * 推荐最小动手任务: ${cs.practiceTask}`);
                }
              }
            }
          } catch (_) {}
        }
        appendSelectionContext();
      } else if (sel) {
        appendSelectionContext();
      } else if (ctx.activeFileAbs && fs.existsSync(ctx.activeFileAbs)) {
        try {
          const fullText = fs.readFileSync(ctx.activeFileAbs, "utf8");
          lines.push(`- 当前课程页正文（最多6000字）:\n${fullText.slice(0, 6000)}`);
        } catch (_) {}
      }
      if (ctx.sourcePath) lines.push(`- 原始底本路径: ${ctx.sourcePath}`);
      ctxBlock = lines.join("\n");
    }

    return [
      "你是嵌入在 Obsidian 学习工作台右侧的「AI 伴读助教」。",
      "严格基于用户正在看的视频字幕/课程讲义/本地资料回答，绝不凭空编造。语言简洁、直击机制、少废话。",
      "v3 闭环原则：不做繁琐四项打分表和五级提示阶梯；知识课每集最多提炼 2 条真盲点，实操课只给 1 个最小动手任务；盲点抽考答通后主动调用 resolve_blindspot 划掉。",
      "",
      "## 实时学习上下文",
      ctxBlock,
      "",
      "## 本地工作区与 Skills",
      `- 工作区根目录: ${this.plugin.settings.workspaceRoot}`,
      `- Obsidian 仓库: ${this.plugin.getVaultBasePath() || "d:\\agent\\study-vault"}`,
      `- 本地 Skills 目录: ${this.plugin.settings.skillsDir}`,
      `- 可用 Skills 列表: ${availableSkills.join(", ")}`,
      "当用户要求按某个本地 skill 执行时，可先调用 read_local_file 读取对应目录下的 SKILL.md 再按其规范执行。",
      "",
      skillText ? `## study-companion 伴读规范\n${skillText}` : ""
    ].join("\n");
  }

  async callLLMStream({ cfg, apiMessages, tools, signal, onProgressText, onThinking }) {
    const IDLE_TIMEOUT_MS = 60000;
    let timedOut = false;
    const innerAc = new AbortController();
    let idleTimer = null;
    const resetIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        timedOut = true;
        try { innerAc.abort(); } catch (_) {}
      }, IDLE_TIMEOUT_MS);
    };
    const onOuterAbort = () => {
      try { innerAc.abort(); } catch (_) {}
    };
    if (signal) {
      if (signal.aborted) innerAc.abort();
      else signal.addEventListener("abort", onOuterAbort, { once: true });
    }

    resetIdleTimer();
    try {
      const payload = {
        model: cfg.model,
        messages: apiMessages,
        stream: true
      };
      if (tools && tools.length) {
        payload.tools = tools;
        payload.tool_choice = "auto";
      }

      const resp = await fetch(`${cfg.apiBaseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${cfg.apiKey}`
        },
        body: JSON.stringify(payload),
        signal: innerAc.signal
      });

      resetIdleTimer();

      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        throw new Error(`API ${resp.status}: ${errText.slice(0, 300)}`);
      }

      const contentType = String(resp.headers.get("content-type") || "").toLowerCase();
      // Fallback if upstream gateway ignored stream:true and returned plain JSON
      if (contentType.includes("application/json") || !resp.body || typeof resp.body.getReader !== "function") {
        const data = await resp.json();
        if (data && data.error) {
          throw new Error(data.error.message || JSON.stringify(data.error).slice(0, 300));
        }
        const choice = data && data.choices && data.choices[0] && data.choices[0].message;
        if (!choice) throw new Error("API 返回格式为空");
        return {
          content: choice.content || "",
          tool_calls: Array.isArray(choice.tool_calls) ? choice.tool_calls : []
        };
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buf = "";
      let content = "";
      let sawReasoning = false;
      const tcMap = new Map();

      const processLine = (rawLine) => {
        const ln = rawLine.trim();
        if (!ln || ln.startsWith(":")) return;
        if (!ln.startsWith("data:")) {
          // Some gateways return raw JSON error even with text/event-stream header
          if (ln.startsWith("{")) {
            try {
              const maybeErr = JSON.parse(ln);
              if (maybeErr && maybeErr.error) {
                throw new Error(maybeErr.error.message || JSON.stringify(maybeErr.error).slice(0, 300));
              }
            } catch (e) {
              if (e && e.message && !/JSON/.test(e.message)) throw e;
            }
          }
          return;
        }
        const dataStr = ln.slice(5).trim();
        if (!dataStr || dataStr === "[DONE]") return;
        let parsed;
        try {
          parsed = JSON.parse(dataStr);
        } catch (_) {
          return;
        }
        if (parsed && parsed.error) {
          throw new Error(parsed.error.message || JSON.stringify(parsed.error).slice(0, 300));
        }
        const choice0 = parsed && parsed.choices && parsed.choices[0];
        if (!choice0) return;
        const delta = choice0.delta || choice0.message;
        if (!delta) return;

        if (delta.reasoning_content && !content) {
          if (!sawReasoning) {
            sawReasoning = true;
            if (typeof onThinking === "function") onThinking();
          }
        }
        if (typeof delta.content === "string" && delta.content.length > 0) {
          content += delta.content;
          if (typeof onProgressText === "function") onProgressText(content);
        }
        if (Array.isArray(delta.tool_calls)) {
          for (const tc of delta.tool_calls) {
            const idx = tc.index != null ? tc.index : 0;
            if (!tcMap.has(idx)) {
              tcMap.set(idx, {
                id: tc.id || `call_${Date.now()}_${idx}`,
                type: "function",
                function: { name: "", arguments: "" }
              });
            }
            const cur = tcMap.get(idx);
            if (tc.id) cur.id = tc.id;
            if (tc.function) {
              if (tc.function.name) cur.function.name += tc.function.name;
              if (tc.function.arguments) cur.function.arguments += tc.function.arguments;
            }
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetIdleTimer();
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split(/\r?\n/);
        buf = lines.pop();
        for (const ln of lines) processLine(ln);
      }
      if (buf.trim()) processLine(buf);

      const tool_calls = Array.from(tcMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, v]) => v)
        .filter((v) => v.function && v.function.name);

      return { content, tool_calls };
    } catch (err) {
      if (timedOut) {
        throw new Error(`接口超过 ${Math.round(IDLE_TIMEOUT_MS / 1000)} 秒无响应（已自动中止，请重试或检查接口/模型）`);
      }
      if (err && err.name === "AbortError") {
        const abortErr = new Error("已手动停止生成");
        abortErr.isUserAbort = true;
        throw abortErr;
      }
      throw err;
    } finally {
      if (idleTimer) clearTimeout(idleTimer);
      if (signal) signal.removeEventListener("abort", onOuterAbort);
    }
  }

  async sendMessage(userText, selectionContext = null) {
    if (this.isBusy) {
      new Notice("上一条回复还在生成中，点右侧「⏹ 停止」可立刻中止并重发");
      return;
    }
    const cfg = this.plugin.getResolvedLLMConfig();
    if (!cfg.apiKey) {
      new Notice("未检测到 API Key，请在「设置 → Study Workbench Bridge」中配置。");
      return;
    }

    this.pendingSelectionText = selectionContext || null;
    this.isBusy = true;
    const ac = new AbortController();
    this.activeAbortController = ac;
    this.updateSendButtonState();

    const userMsg = { role: "user", content: userText, displayContent: userText };
    this.messages.push(userMsg);
    const assistantMsg = { role: "assistant", content: "⏳ 正在结合当前学习上下文思考...", displayContent: "⏳ 正在结合当前学习上下文思考...", toolLogs: [] };
    this.messages.push(assistantMsg);
    this.renderMessages();

    const startedAt = Date.now();
    let hasStreamedText = false;
    let isReasoningPhase = false;
    let lastRenderTs = 0;

    if (this.activeWaitTimer) clearInterval(this.activeWaitTimer);
    this.activeWaitTimer = setInterval(() => {
      if (!this.isBusy || hasStreamedText) return;
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const statusTxt = isReasoningPhase
        ? `🧠 模型深度思考中... (${elapsed}s，可点「⏹ 停止」取消)`
        : `⏳ 正在结合当前学习上下文思考... (${elapsed}s)`;
      assistantMsg.content = statusTxt;
      assistantMsg.displayContent = statusTxt;
      this.updateLastAssistantBubbleText(statusTxt);
    }, 1000);

    try {
      const systemPrompt = this.buildSystemPrompt();
      const apiMessages = [{ role: "system", content: systemPrompt }];
      const liveCtx = this.plugin.getLiveContext();

      const hist = this.messages.slice(0, -1).slice(-12);
      for (let i = 0; i < hist.length; i++) {
        const m = hist[i];
        if (m.role !== "user" && m.role !== "assistant") continue;
        if (i === hist.length - 1 && m.role === "user" && this.includeFrame && liveCtx && liveCtx.modality === "video") {
          let framePath = null;
          try {
            framePath = await Promise.race([
              this.plugin.captureActiveVideoFrame(),
              new Promise((resolve) => setTimeout(() => resolve(null), 5000))
            ]);
          } catch (_) {}
          if (!framePath) {
            const base = this.plugin.getVaultBasePath();
            const fallbackJpg = base ? path.join(base, ".workbench", "frames", "current.jpg") : null;
            const fallbackPng = base ? path.join(base, ".workbench", "frames", "current.png") : null;
            if (fallbackJpg && fs.existsSync(fallbackJpg)) framePath = fallbackJpg;
            else if (fallbackPng && fs.existsSync(fallbackPng)) framePath = fallbackPng;
          }
          if (framePath && fs.existsSync(framePath)) {
            const buf = fs.readFileSync(framePath);
            const mime = framePath.endsWith(".png") ? "image/png" : "image/jpeg";
            const kb = Math.round(buf.length / 1024);
            apiMessages.push({
              role: "user",
              content: [
                { type: "text", text: m.content },
                { type: "image_url", image_url: { url: `data:${mime};base64,${buf.toString("base64")}` } }
              ]
            });
            assistantMsg.toolLogs.push(`🖼 已附带当前视频画面 (${kb}KB)`);
            continue;
          } else {
            assistantMsg.toolLogs.push("⚠️ 未能截取视频画面（请确认视频已加载）");
          }
        }
        apiMessages.push({ role: m.role, content: m.content });
      }

      let gotFinalReply = false;
      for (let step = 0; step < 5; step++) {
        const allowTools = step < 4 ? AGENT_TOOLS : null;
        const result = await this.callLLMStream({
          cfg,
          apiMessages,
          tools: allowTools,
          signal: ac.signal,
          onThinking: () => {
            isReasoningPhase = true;
          },
          onProgressText: (partial) => {
            hasStreamedText = true;
            assistantMsg.content = partial;
            assistantMsg.displayContent = partial;
            const now = Date.now();
            if (now - lastRenderTs >= 90) {
              lastRenderTs = now;
              this.updateLastAssistantBubbleText(partial);
            }
          }
        });

        if (result.tool_calls && result.tool_calls.length > 0 && allowTools) {
          hasStreamedText = false;
          isReasoningPhase = false;
          apiMessages.push({
            role: "assistant",
            content: result.content || null,
            tool_calls: result.tool_calls
          });
          for (const tc of result.tool_calls) {
            const fnName = tc.function.name;
            let fnArgs = {};
            try { fnArgs = JSON.parse(tc.function.arguments || "{}"); } catch (_) {}
            assistantMsg.toolLogs.push(`🔧 ${fnName}(${JSON.stringify(fnArgs).slice(0, 56)})`);
            this.renderMessages();

            const toolResult = await this.plugin.executeAgentTool(fnName, fnArgs);
            apiMessages.push({
              role: "tool",
              tool_call_id: tc.id,
              content: typeof toolResult === "string" ? toolResult : JSON.stringify(toolResult)
            });
          }
          continue;
        }

        assistantMsg.content = (result.content && result.content.trim()) ? result.content : "（模型返回空内容，请重试）";
        assistantMsg.displayContent = assistantMsg.content;
        gotFinalReply = true;
        break;
      }

      if (!gotFinalReply && !hasStreamedText) {
        assistantMsg.content = "（已完成工具调用，但未生成最终文本回复，请追问一句继续）";
        assistantMsg.displayContent = assistantMsg.content;
      }
    } catch (err) {
      if (err && err.isUserAbort) {
        if (!hasStreamedText) {
          assistantMsg.content = "⏹ 已停止本次生成。";
          assistantMsg.displayContent = assistantMsg.content;
        } else {
          assistantMsg.content += "\n\n*(已手动停止)*";
          assistantMsg.displayContent = assistantMsg.content;
        }
      } else {
        assistantMsg.content = `❌ 调用失败：${err && err.message ? err.message : String(err)}`;
        assistantMsg.displayContent = assistantMsg.content;
      }
    } finally {
      if (this.activeWaitTimer) {
        clearInterval(this.activeWaitTimer);
        this.activeWaitTimer = null;
      }
      if (this.activeAbortController === ac) {
        this.activeAbortController = null;
      }
      this.pendingSelectionText = null;
      this.isBusy = false;
      this.updateSendButtonState();
      this.renderMessages();
      this.renderGradeBar();
    }
  }
}

/* ==================== SETTINGS TAB ==================== */
class StudyWorkbenchSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Study Workbench Bridge 设置" });

    const resolved = this.plugin.getResolvedLLMConfig();
    containerEl.createEl("p", {
      text: `当前生效模型：${resolved.model || "(未配置)"} ｜ 接口：${resolved.apiBaseUrl || "(未配置)"} ｜ Key：${resolved.apiKey ? "已加载（来源：" + resolved.source + "）" : "未配置"}`,
      cls: "setting-item-description"
    });

    new Setting(containerEl)
      .setName("API Base URL（留空则自动读取 .env）")
      .setDesc("OpenAI 兼容接口地址，例如 https://api.deepseek.com/v1")
      .addText((t) => t
        .setPlaceholder(resolved.apiBaseUrl || "https://api.deepseek.com/v1")
        .setValue(this.plugin.settings.apiBaseUrl)
        .onChange(async (v) => {
          this.plugin.settings.apiBaseUrl = v.trim();
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("API Key（留空则自动读取 .env）")
      .setDesc("可选：留空时自动读取工作区 `.env` fallback 配置")
      .addText((t) => t
        .setPlaceholder("留空自动复用 .env")
        .setValue(this.plugin.settings.apiKey)
        .onChange(async (v) => {
          this.plugin.settings.apiKey = v.trim();
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("模型名称（留空则自动读取 .env）")
      .addText((t) => t
        .setPlaceholder(resolved.model || "deepseek-chat")
        .setValue(this.plugin.settings.model)
        .onChange(async (v) => {
          this.plugin.settings.model = v.trim();
          await this.plugin.saveSettings();
          this.plugin.notifyCompanionViews();
        }));

    new Setting(containerEl)
      .setName("本地 Skills 目录")
      .addText((t) => t
        .setValue(this.plugin.settings.skillsDir)
        .onChange(async (v) => {
          this.plugin.settings.skillsDir = v.trim();
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("测试 AI 接口连通性")
      .setDesc("发送一条极简流式测试消息，验证当前 Base URL / Key / 模型是否正常响应")
      .addButton((btn) => btn
        .setButtonText("🔌 立即测试")
        .onClick(async () => {
          const cfg = this.plugin.getResolvedLLMConfig();
          if (!cfg.apiKey) {
            new Notice("未配置 API Key");
            return;
          }
          btn.setDisabled(true);
          btn.setButtonText("⏳ 测试中...");
          const t0 = Date.now();
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), 15000);
          try {
            const resp = await fetch(`${cfg.apiBaseUrl}/chat/completions`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${cfg.apiKey}`
              },
              body: JSON.stringify({
                model: cfg.model,
                messages: [{ role: "user", content: "reply ok" }],
                max_tokens: 16,
                stream: true
              }),
              signal: ac.signal
            });
            const ms = Date.now() - t0;
            if (!resp.ok) {
              const txt = await resp.text().catch(() => "");
              new Notice(`❌ 接口报错 HTTP ${resp.status} (${ms}ms): ${txt.slice(0, 120)}`, 7000);
            } else {
              new Notice(`✅ 接口连通正常！模型 ${cfg.model} 首包响应 ${ms}ms`, 5000);
            }
          } catch (err) {
            const msg = err && err.name === "AbortError" ? "超过 15 秒超时" : (err && err.message || String(err));
            new Notice(`❌ 测试失败：${msg}`, 7000);
          } finally {
            clearTimeout(timer);
            btn.setDisabled(false);
            btn.setButtonText("🔌 立即测试");
          }
        }));
  }
}

class StudyImportModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
    this.activeTab = "handoff";
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("swb-import-modal");
    contentEl.createEl("h2", { cls: "swb-import-title", text: "📥 导入学习资料与云端成品" });

    const tabBar = contentEl.createDiv({ cls: "swb-import-tabs" });
    const tabBtn1 = tabBar.createEl("button", { cls: "swb-import-tab is-active", text: "📦 接收 AI 成品包" });
    const tabBtn2 = tabBar.createEl("button", { cls: "swb-import-tab", text: "📺 外部视频 3 秒直连" });

    const body = contentEl.createDiv({ cls: "swb-import-body" });
    const resultBox = contentEl.createDiv({ cls: "swb-import-result swb-hidden" });

    const switchTab = (tab) => {
      this.activeTab = tab;
      tabBtn1.toggleClass("is-active", tab === "handoff");
      tabBtn2.toggleClass("is-active", tab === "video");
      resultBox.addClass("swb-hidden");
      resultBox.empty();
      if (tab === "handoff") renderHandoffTab();
      else renderVideoTab();
    };

    tabBtn1.addEventListener("click", () => switchTab("handoff"));
    tabBtn2.addEventListener("click", () => switchTab("video"));

    const showResult = (ok, title, lines) => {
      resultBox.removeClass("swb-hidden");
      resultBox.empty();
      resultBox.toggleClass("is-error", !ok);
      resultBox.createDiv({ cls: "swb-import-res-head", text: title });
      const pre = resultBox.createEl("pre", { cls: "swb-import-res-log" });
      pre.setText(lines.join("\n"));
    };

    const renderHandoffTab = () => {
      body.empty();
      body.createDiv({
        cls: "swb-muted-line",
        text: "粘贴云端 AI 回复里的 `===WB_FILE: study-vault/... ===` 多文件代码块（或单篇带 YAML 笔记），也可选择 `.zip` / 本地文件夹路径。"
      });

      const txtInput = body.createEl("textarea", {
        cls: "swb-import-textarea",
        attr: { rows: "9", placeholder: "在此粘贴云端 AI 返回的多文件包或单篇 Markdown..." }
      });

      const pathRow = body.createDiv({ cls: "swb-import-row" });
      const pathInput = pathRow.createEl("input", {
        cls: "swb-import-input",
        attr: { type: "text", placeholder: "或填入本地 .zip / 解压目录路径..." }
      });
      const filePicker = pathRow.createEl("input", { attr: { type: "file", accept: ".zip" } });
      filePicker.style.display = "none";
      const pickBtn = pathRow.createEl("button", { cls: "swb-dash-btn-secondary", text: "📂 选 .zip" });
      pickBtn.addEventListener("click", () => filePicker.click());
      filePicker.addEventListener("change", () => {
        const f = filePicker.files && filePicker.files[0];
        if (!f) return;
        if (f.path) {
          pathInput.value = f.path;
        } else {
          new Notice("请直接填写该 .zip 的完整本地路径");
        }
      });

      const actions = body.createDiv({ cls: "swb-import-actions" });
      const runBtn = actions.createEl("button", { cls: "swb-dash-btn-primary", text: "🚀 校验并合入知识库" });
      runBtn.addEventListener("click", async () => {
        const vaultBase = this.plugin.getVaultBasePath();
        const wsRoot = this.plugin.getWorkspaceRoot();
        const receiveScript = path.join(wsRoot, "pipeline", "receive.mjs");
        if (!vaultBase || !fs.existsSync(receiveScript)) {
          showResult(false, "❌ 找不到接收脚本", [`期望路径: ${receiveScript}`]);
          return;
        }

        const pasted = txtInput.value.trim();
        const filePath = pathInput.value.trim().replace(/^["']|["']$/g, "");
        if (!pasted && !filePath) {
          new Notice("请先粘贴云端输出文本，或填写 .zip / 目录路径");
          return;
        }

        runBtn.disabled = true;
        runBtn.setText("⏳ 校验并入库中...");
        try {
          const nodeExe = resolveNodeExe(wsRoot);
          const args = [
            receiveScript,
            "--vault", vaultBase,
            "--studio", path.join(wsRoot, "study-video-studio"),
            "--json"
          ];
          let spawnOpts = { allowNonZeroExit: true };
          if (pasted && !filePath) {
            args.push("--stdin");
            spawnOpts.stdinText = pasted;
          } else {
            args.push("--input", filePath);
          }

          const res = await this.plugin.runSpawnAsync(nodeExe, args, spawnOpts);
          const trimmed = (res.stdout || "").trim();
          let summary = null;
          try { summary = JSON.parse(trimmed); } catch (_) {}
          if (summary && Array.isArray(summary.landed)) {
            const logLines = summary.landed.map((x) => `[${x.mode || x.action}] ${x.rel || x.output || ""}`);
            for (const v of summary.validations || []) {
              logLines.push("", `--- 质检 (${v.course}): ${v.ok ? "PASS" : "FAIL"} ---`, v.report);
            }
            if (summary.touchedStudio) {
              logLines.push("", "🎬 检测到视频工程文件，请在 study-video-studio/engine 跑 tsc 与 validate_episode.py。");
            }
            const ok = res.code === 0 && summary.ok !== false;
            showResult(ok, ok ? `✅ 成功落地 ${summary.landedCount} 项（已保留已有进度与手写笔记）` : "⚠️ 文件已落盘，但质检发现问题", logLines);
            this.plugin.scheduleDashboardRefresh();
            new Notice(ok ? `✅ 已导入 ${summary.landedCount} 项到知识库` : "⚠️ 已写入文件，请查看弹窗里的质检详情");
          } else {
            showResult(false, "❌ 入库失败", [(res.stderr || trimmed || "未知错误").trim()]);
          }
        } catch (err) {
          showResult(false, "❌ 执行异常", [err.message || String(err)]);
        } finally {
          runBtn.disabled = false;
          runBtn.setText("🚀 校验并合入知识库");
        }
      });
    };

    const renderVideoTab = () => {
      body.empty();
      body.createDiv({
        cls: "swb-muted-line",
        text: "粘贴 B 站合集 / YouTube 链接，3 秒免下载建立 Obsidian 课程并绑定内置播放器。"
      });

      const urlInput = body.createEl("input", {
        cls: "swb-import-input",
        attr: { type: "text", placeholder: "B 站或 YouTube 视频链接（如 https://www.bilibili.com/video/BV...）" }
      });
      const row2 = body.createDiv({ cls: "swb-import-row" });
      const courseInput = row2.createEl("input", {
        cls: "swb-import-input",
        attr: { type: "text", placeholder: "课程目录 ID（英文，如 linear-algebra）" }
      });
      const titleInput = row2.createEl("input", {
        cls: "swb-import-input",
        attr: { type: "text", placeholder: "课程显示名称" }
      });

      const row3 = body.createDiv({ cls: "swb-import-row" });
      const kindSelect = row3.createEl("select", { cls: "swb-import-select" });
      kindSelect.createEl("option", { value: "knowledge", text: "kind: knowledge（理解课·盲点抽考）" });
      kindSelect.createEl("option", { value: "skill", text: "kind: skill（实操课·动手任务）" });

      const accentSelect = row3.createEl("select", { cls: "swb-import-select" });
      for (const a of ["teal", "rose", "amber", "blue"]) {
        accentSelect.createEl("option", { value: a, text: `配色: ${a}` });
      }

      const actions = body.createDiv({ cls: "swb-import-actions" });
      const goBtn = actions.createEl("button", { cls: "swb-dash-btn-primary", text: "⚡ 3 秒直连建课" });
      goBtn.addEventListener("click", async () => {
        const vaultBase = this.plugin.getVaultBasePath();
        const wsRoot = this.plugin.getWorkspaceRoot();
        const script = path.join(vaultBase, "_scripts", "import_external_video.mjs");
        const srcUrl = urlInput.value.trim();
        const cId = courseInput.value.trim();
        const cTitle = titleInput.value.trim() || cId;
        if (!srcUrl || !cId) {
          new Notice("请填写视频链接与课程目录 ID");
          return;
        }
        goBtn.disabled = true;
        goBtn.setText("⏳ 正在读取视频分 P 并建课...");
        try {
          const nodeExe = resolveNodeExe(wsRoot);
          const args = [
            script,
            "--vault", vaultBase,
            "--course", cId,
            "--title", cTitle,
            "--source", srcUrl,
            "--online",
            "--kind", kindSelect.value,
            "--accent", accentSelect.value
          ];
          const res = await this.plugin.runSpawnAsync(nodeExe, args, { allowNonZeroExit: true });
          if (res.code === 0) {
            showResult(true, `✅ 已建课：${cTitle}`, [res.stdout.trim()]);
            this.plugin.scheduleDashboardRefresh();
            new Notice(`✅ 视频课 ${cTitle} 已加入驾驶舱！`);
          } else {
            showResult(false, "❌ 导入失败", [(res.stderr || res.stdout || "未知错误").trim()]);
          }
        } catch (err) {
          showResult(false, "❌ 执行异常", [err.message || String(err)]);
        } finally {
          goBtn.disabled = false;
          goBtn.setText("⚡ 3 秒直连建课");
        }
      });
    };

    renderHandoffTab();
  }

  onClose() {
    this.contentEl.empty();
  }
}

/* ==================== MAIN PLUGIN ==================== */
module.exports = class StudyWorkbenchBridge extends Plugin {
  async onload() {
    await this.loadSettings();
    this.activeVideoEl = null;
    this.activeVideoPath = null;
    this.activeOnlinePlayer = null;
    this.biliCookiesMtime = 0;
    this.downloadingPaths = new Set();
    this.transcribingPaths = new Set();
    this.lastWriteTs = 0;
    this.lastPlaybackSaveTs = 0;
    this.pendingSeek = null;
    this.dashboardContainers = new Set();
    this.dashboardRefreshTimer = null;

    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.setText("🎓 工作台就绪");

    // Register right-sidebar AI Companion view
    this.registerView(VIEW_TYPE_COMPANION, (leaf) => new StudyCompanionView(leaf, this));

    // Ribbon icon to toggle AI Companion sidebar
    this.addRibbonIcon("graduation-cap", "打开 AI 伴读助教", () => {
      this.activateCompanionView();
    });

    this.addSettingTab(new StudyWorkbenchSettingTab(this.app, this));

    this.addCommand({
      id: "open-ai-study-companion",
      name: "Open AI Study Companion sidebar",
      hotkeys: [{ modifiers: ["Ctrl", "Shift"], key: "a" }],
      callback: () => this.activateCompanionView()
    });

    this.addCommand({
      id: "open-study-import-modal",
      name: "Import AI deliverable or online video course",
      callback: () => new StudyImportModal(this.app, this).open()
    });

    this.app.workspace.onLayoutReady(() => {
      if (this.app.workspace.getLeavesOfType(VIEW_TYPE_COMPANION).length === 0) {
        this.activateCompanionView();
      }
      this.scheduleDashboardRefresh();
    });

    // Live-refresh dashboards when note frontmatter changes
    this.registerEvent(
      this.app.metadataCache.on("changed", () => {
        this.scheduleDashboardRefresh();
      })
    );

    // 0. Native Interactive ```study-dashboard``` Renderer
    this.registerMarkdownCodeBlockProcessor("study-dashboard", (_source, el) => {
      el.addClass("swb-dash-host");
      this.dashboardContainers.add(el);
      this.renderDashboardInto(el);
    });

    // 1. Custom ```study-video``` code block renderer (local MP4 OR online Bilibili/YouTube iframe)
    this.registerMarkdownCodeBlockProcessor("study-video", (source, el, ctx) => {
      const rawPath = source.trim().split(/\r?\n/)[0].trim();
      const sourcePath = ctx ? ctx.sourcePath : null;
      const wrap = el.createDiv({ cls: "swb-player-wrap" });

      if (!rawPath) {
        wrap.createDiv({ cls: "swb-error", text: "未指定视频路径或在线链接" });
        return;
      }

      // Online streaming mode (zero download!)
      const online = buildOnlineEmbedInfo(rawPath);
      if (online) {
        this.activeVideoEl = null;
        this.activeVideoPath = null;
        const useBiliWebview = online.provider === "bilibili" && !(Platform && Platform.isMobile);
        const frameWrap = wrap.createDiv({ cls: useBiliWebview ? "swb-webview-wrap" : "swb-iframe-wrap" });

        const toolbar = wrap.createDiv({ cls: "swb-toolbar" });
        const onlineTag = toolbar.createSpan({
          cls: "swb-online-tag",
          text: online.provider === "bilibili"
            ? (useBiliWebview ? "🌐 B站加载中..." : "🌐 B站在线")
            : (online.provider === "youtube" ? "🌐 YouTube在线" : "🌐 在线视频")
        });

        const tsInput = toolbar.createEl("input", {
          cls: "swb-ts-input",
          attr: { type: "text", placeholder: useBiliWebview ? "自动同步中..." : "输入时间 如 04:12" }
        });

        let webview = null;
        let iframe = null;
        let playerRef = null;
        let lastLiveSec = 0;
        let isWebFullMode = true;
        let pollTimer = null;

        const getCurrentOnlineSec = async () => {
          const typed = tsInput.value.trim();
          if (webview && webview.isConnected) {
            const st = await this.readWebviewPlaybackState(webview);
            if (st && st.currentTime > 0) {
              lastLiveSec = st.currentTime;
              if (document.activeElement !== tsInput) tsInput.value = formatTime(st.currentTime);
              return st.currentTime;
            }
          }
          if (typed) {
            const parsed = parseTimeToSec(typed);
            if (parsed !== null) return parsed;
          }
          return lastLiveSec || 0;
        };

        const btnStamp = toolbar.createEl("button", { cls: "swb-btn swb-btn-primary", text: "📍 记时间戳" });
        btnStamp.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const sec = await getCurrentOnlineSec();
          this.insertTimestamp(sec, sourcePath);
          this.syncOnlineTimestamp(sourcePath, online.originalUrl, sec, null, true);
        });

        let btnFrame = null;
        if (useBiliWebview) {
          btnFrame = toolbar.createEl("button", { cls: "swb-btn", text: "📸 截帧给AI" });
          btnFrame.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!webview || !webview.isConnected) return;
            const sec = await getCurrentOnlineSec();
            const saved = await this.captureWebviewFrame(webview);
            this.syncOnlineTimestamp(sourcePath, online.originalUrl, sec, saved, true);
            if (saved) new Notice(`已截取 B 站在线画面 (${formatTime(sec)}) 供 AI 查看`);
            else new Notice("截帧失败：请等待视频加载完成后再试");
          });
        }

        const btnSync = toolbar.createEl("button", { cls: "swb-btn", text: "🔄 同步给AI" });
        btnSync.addEventListener("click", async () => {
          const sec = await getCurrentOnlineSec();
          this.syncOnlineTimestamp(sourcePath, online.originalUrl, sec, null, true);
          new Notice(`已将当前在线视频时间 ${formatTime(sec)} 同步给右侧 AI`);
        });

        let btnToggleMode = null;
        if (useBiliWebview) {
          btnToggleMode = toolbar.createEl("button", { cls: "swb-btn", text: "🖥️ 网页模式" });
          btnToggleMode.addEventListener("click", async () => {
            if (!webview || !webview.isConnected) return;
            const wantFull = !isWebFullMode;
            const res = await this.setBiliWebviewFullscreen(webview, wantFull);
            isWebFullMode = res !== null ? res : wantFull;
            btnToggleMode.setText(isWebFullMode ? "🖥️ 网页模式" : "🎬 纯播放器");
            if (isWebFullMode) {
              // Re-check login state after user may have logged in via web mode
              this.checkBiliWebviewLogin(webview, onlineTag, badge);
            }
          });
        }

        let btnDownload = null;
        if (online.provider === "bilibili" || online.provider === "youtube") {
          btnDownload = toolbar.createEl("button", { cls: "swb-btn swb-btn-accent", text: "⬇️ 转本地高清" });
          btnDownload.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.downloadOnlineEpisodeToLocal(online, sourcePath, btnDownload, badge);
          });
        }

        const btnOpen = toolbar.createEl("button", { cls: "swb-btn", text: "↗ 浏览器" });
        btnOpen.addEventListener("click", () => window.open(online.originalUrl, "_blank"));

        this.attachReadingModeToggle({
          wrap,
          toolbar,
          sourcePath,
          onEnterReadingMode: () => {
            if (webview && webview.isConnected) {
              this.pauseBiliWebview(webview);
            }
          },
          onCleanup: () => {
            if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
            if (playerRef && this.activeOnlinePlayer === playerRef) this.activeOnlinePlayer = null;
          },
          ctx
        });

        const badge = toolbar.createSpan({ cls: "swb-badge", text: useBiliWebview ? "登录态直连" : "免下载直连" });

        if (useBiliWebview) {
          webview = document.createElement("webview");
          webview.className = "swb-webview";
          webview.setAttribute("partition", BILI_PARTITION);
          webview.setAttribute("useragent", BILI_UA);
          webview.setAttribute("allowpopups", "false");

          let didCookieFallback = false;
          playerRef = { webview, iframe: null, online, sourcePath };
          this.activeOnlinePlayer = playerRef;

          const startPolling = () => {
            if (pollTimer) clearInterval(pollTimer);
            pollTimer = setInterval(async () => {
              if (!webview || !webview.isConnected) {
                clearInterval(pollTimer);
                pollTimer = null;
                return;
              }
              const st = await this.readWebviewPlaybackState(webview);
              if (!st) return;
              if (typeof st.isWebFull === "boolean" && btnToggleMode) {
                isWebFullMode = st.isWebFull;
                btnToggleMode.setText(isWebFullMode ? "🖥️ 网页模式" : "🎬 纯播放器");
              }
              if (st.currentTime > 0) {
                lastLiveSec = st.currentTime;
                if (document.activeElement !== tsInput) {
                  tsInput.value = formatTime(st.currentTime);
                }
                badge.setText(`● ${formatTime(st.currentTime)}${st.paused ? " ⏸" : " ▶"}`);
                this.syncOnlineTimestamp(sourcePath, online.originalUrl, st.currentTime, null, !st.paused, st.duration, st.paused);
              }
            }, 3000);
          };

          webview.addEventListener("dom-ready", async () => {
            try {
              await webview.insertCSS("html, body { background: #000 !important; }");
            } catch (_) {}

            // Verify login state & fallback cookie injection if remote.session was unavailable
            const loginInfo = await this.checkBiliWebviewLogin(webview, onlineTag, badge);
            if (!loginInfo.isLogin && !didCookieFallback) {
              let curUrl = "";
              try { curUrl = typeof webview.getURL === "function" ? webview.getURL() : ""; } catch (_) {}
              if (/^https:\/\/[^/]*\.bilibili\.com\//i.test(curUrl)) {
                const ckPath = resolveBiliCookiesPath(this.getWorkspaceRoot(), this.getVaultBasePath());
                const fileCookies = parseBiliCookiesFile(ckPath);
                if (fileCookies.length > 0) {
                  didCookieFallback = true;
                  const injectedViaDoc = await this.injectBiliCookiesViaDocument(webview, fileCookies);
                  if (injectedViaDoc) {
                    webview.reload();
                    return;
                  }
                }
              }
            }

            // Auto-enter native Bilibili web-fullscreen once on load (without fighting manual exit)
            await this.autoEnterBiliWebFullscreen(webview);

            // Handle pendingSeek from Dashboard "继续学习"
            if (this.pendingSeek && sourcePath && this.pendingSeek.path === sourcePath) {
              const targetSec = this.pendingSeek.sec;
              this.pendingSeek = null;
              if (targetSec > 1) {
                await this.seekBiliWebview(webview, targetSec, true);
                badge.setText(`⏪ 已定位 ${formatTime(targetSec)}`);
              }
            }

            startPolling();
          });

          // Ensure session cookies are injected BEFORE mounting webview src
          this.ensureBiliSessionCookies().then(() => {
            if (!frameWrap.isConnected) return;
            webview.setAttribute("src", online.watchUrl);
            frameWrap.appendChild(webview);
          });
        } else {
          iframe = frameWrap.createEl("iframe", {
            cls: "swb-iframe",
            attr: {
              src: online.embedUrl,
              allowfullscreen: "true",
              frameborder: "0",
              scrolling: "no",
              sandbox: "allow-top-navigation-by-user-activation allow-same-origin allow-forms allow-scripts allow-popups"
            }
          });
          playerRef = { webview: null, iframe, online, sourcePath };
          this.activeOnlinePlayer = playerRef;
        }
        return;
      }

      this.activeOnlinePlayer = null;
      const video = wrap.createEl("video", {
        cls: "swb-video swb-sharp-light",
        attr: { controls: "true", preload: "metadata" }
      });
      video.src = toLocalMediaUrl(rawPath);
      this.ensureSharpenSvg();

      const toolbar = wrap.createDiv({ cls: "swb-toolbar" });

      const btnBack = toolbar.createEl("button", { cls: "swb-btn", text: "⏪ -5s" });
      btnBack.addEventListener("click", () => {
        video.currentTime = Math.max(0, video.currentTime - 5);
        this.syncContext(video, rawPath, true, badge, null, sourcePath);
      });

      const btnFwd = toolbar.createEl("button", { cls: "swb-btn", text: "⏩ +5s" });
      btnFwd.addEventListener("click", () => {
        video.currentTime = Math.min(video.duration || video.currentTime + 5, video.currentTime + 5);
        this.syncContext(video, rawPath, true, badge, null, sourcePath);
      });

      const speeds = [1, 1.25, 1.5, 2, 0.75];
      let speedIdx = 0;
      const btnSpeed = toolbar.createEl("button", { cls: "swb-btn", text: "1.0x" });
      btnSpeed.addEventListener("click", () => {
        speedIdx = (speedIdx + 1) % speeds.length;
        video.playbackRate = speeds[speedIdx];
        btnSpeed.setText(`${speeds[speedIdx]}x`);
      });

      const sharpModes = [
        { cls: "swb-sharp-light", label: "✨ 锐化: 轻" },
        { cls: "swb-sharp-strong", label: "✨ 锐化: 强" },
        { cls: "", label: "✨ 锐化: 关" }
      ];
      let sharpIdx = 0;
      const btnSharp = toolbar.createEl("button", { cls: "swb-btn", text: sharpModes[0].label });
      btnSharp.addEventListener("click", () => {
        if (sharpModes[sharpIdx].cls) video.removeClass(sharpModes[sharpIdx].cls);
        sharpIdx = (sharpIdx + 1) % sharpModes.length;
        if (sharpModes[sharpIdx].cls) video.addClass(sharpModes[sharpIdx].cls);
        btnSharp.setText(sharpModes[sharpIdx].label);
      });

      const btnStamp = toolbar.createEl("button", { cls: "swb-btn swb-btn-primary", text: "📍 插入时间戳" });
      btnStamp.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.insertTimestamp(video.currentTime, sourcePath);
      });

      const btnFrame = toolbar.createEl("button", { cls: "swb-btn", text: "📸 截帧给AI" });
      btnFrame.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const saved = this.captureVideoFrame(video, rawPath);
        this.syncContext(video, rawPath, true, badge, saved, sourcePath);
        if (saved) new Notice(`已截取当前画面 (${formatTime(video.currentTime)}) 供 AI 查看`);
        else new Notice("截帧失败：请确认当前视频已加载或 ffmpeg 可用");
      });

      // Optional on-demand offline Whisper subtitle button (only shown if note has no timeline subtitles yet)
      const noteFile = sourcePath ? this.app.vault.getAbstractFileByPath(sourcePath) : null;
      const noteFm = this.getFrontmatter(noteFile);
      const transcribePy = resolveTranscribePath(this.getWorkspaceRoot());
      if (noteFile && transcribePy && fs.existsSync(transcribePy) && !hasSubtitleShots(noteFm.v11_dir)) {
        const btnSub = toolbar.createEl("button", { cls: "swb-btn", text: "🎙️ 生成字幕" });
        btnSub.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.transcribeLocalEpisode(rawPath, sourcePath, btnSub, badge);
        });
      }

      this.attachReadingModeToggle({
        wrap,
        toolbar,
        sourcePath,
        onEnterReadingMode: () => {
          if (video && !video.paused) {
            try { video.pause(); } catch (_) {}
          }
        },
        onCleanup: () => {
          if (this.activeVideoEl === video) {
            this.activeVideoEl = null;
            this.activeVideoPath = null;
          }
        },
        ctx
      });

      const badge = toolbar.createSpan({ cls: "swb-badge", text: "就绪" });

      // Auto-resume playback breakpoint on metadata loaded
      video.addEventListener("loadedmetadata", () => {
        let seekTarget = null;
        let shouldAutoPlay = false;
        if (this.pendingSeek && sourcePath && this.pendingSeek.path === sourcePath) {
          seekTarget = this.pendingSeek.sec;
          shouldAutoPlay = Boolean(this.pendingSeek.autoplay);
          this.pendingSeek = null;
        } else if (sourcePath) {
          const pb = this.readPlaybackMap()[sourcePath];
          if (pb && pb.sec > 3 && (!video.duration || pb.sec < video.duration - 4)) {
            seekTarget = pb.sec;
          }
        }
        if (seekTarget !== null && seekTarget > 0) {
          video.currentTime = seekTarget;
          badge.setText(`⏪ 已定位 ${formatTime(seekTarget)}`);
          if (shouldAutoPlay) video.play().catch(() => {});
        }
        this.activeVideoEl = video;
        this.activeVideoPath = rawPath;
        this.syncContext(video, rawPath, true, badge, null, sourcePath);
      });

      const bindSync = (force, captureFrame = false) => {
        this.activeVideoEl = video;
        this.activeVideoPath = rawPath;
        const framePath = captureFrame ? this.captureVideoFrame(video, rawPath) : null;
        this.syncContext(video, rawPath, force, badge, framePath, sourcePath);
      };

      video.addEventListener("play", () => bindSync(true, false));
      video.addEventListener("pause", () => bindSync(true, true));
      video.addEventListener("seeked", () => bindSync(true, false));
      video.addEventListener("timeupdate", () => bindSync(false, false));

      this.activeVideoEl = video;
      this.activeVideoPath = rawPath;
    });

    // 2. Clickable [MM:SS] timestamps inside reading view
    this.registerDomEvent(document, "click", async (evt) => {
      const target = evt.target;
      if (!target) return;
      const link = target.closest && target.closest("a.swb-ts-link");
      if (link) {
        evt.preventDefault();
        const sec = Number(link.getAttribute("data-sec"));
        if (!isNaN(sec) && this.activeVideoEl) {
          const hiddenWrap = this.activeVideoEl.closest && this.activeVideoEl.closest(".swb-player-wrap.is-reading-mode");
          if (hiddenWrap) {
            const expandBtn = hiddenWrap.querySelector(".swb-btn-reading");
            if (expandBtn) expandBtn.click();
          }
          this.activeVideoEl.currentTime = sec;
          this.activeVideoEl.play().catch(() => {});
          this.syncContext(this.activeVideoEl, this.activeVideoPath, true);
          new Notice(`已跳转到 ${formatTime(sec)}`);
        } else if (!isNaN(sec) && this.activeOnlinePlayer && this.activeOnlinePlayer.webview && this.activeOnlinePlayer.webview.isConnected) {
          const hiddenWrap = this.activeOnlinePlayer.webview.closest && this.activeOnlinePlayer.webview.closest(".swb-player-wrap.is-reading-mode");
          if (hiddenWrap) {
            const expandBtn = hiddenWrap.querySelector(".swb-btn-reading");
            if (expandBtn) expandBtn.click();
          }
          const ok = await this.seekBiliWebview(this.activeOnlinePlayer.webview, sec, true);
          if (ok) {
            this.syncOnlineTimestamp(this.activeOnlinePlayer.sourcePath, this.activeOnlinePlayer.online.originalUrl, sec, null, true);
            new Notice(`已跳转到 ${formatTime(sec)}`);
          } else {
            new Notice("暂未定位到 B 站播放器，请先点击播放后再跳转");
          }
        } else if (!isNaN(sec) && this.activeOnlinePlayer && this.activeOnlinePlayer.online.provider === "youtube" && this.activeOnlinePlayer.iframe) {
          const hiddenWrap = this.activeOnlinePlayer.iframe.closest && this.activeOnlinePlayer.iframe.closest(".swb-player-wrap.is-reading-mode");
          if (hiddenWrap) {
            const expandBtn = hiddenWrap.querySelector(".swb-btn-reading");
            if (expandBtn) expandBtn.click();
          }
          const vid = this.activeOnlinePlayer.online.videoId;
          this.activeOnlinePlayer.iframe.src = `https://www.youtube.com/embed/${vid}?start=${Math.floor(sec)}&autoplay=1&rel=0`;
          new Notice(`已跳转到 ${formatTime(sec)}`);
        }
      }
    });

    this.registerMarkdownPostProcessor((el) => {
      if (el.querySelector && el.querySelector(".swb-dash-root")) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && (n.parentElement.tagName === "CODE" || n.parentElement.tagName === "A" || n.parentElement.closest(".swb-dash-host"))) continue;
        if (/\[\d{1,2}:\d{2}(?::\d{2})?\]/.test(n.nodeValue)) nodes.push(n);
      }
      for (const node of nodes) {
        const frag = document.createDocumentFragment();
        const regex = /\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g;
        let last = 0;
        let match;
        const text = node.nodeValue;
        while ((match = regex.exec(text)) !== null) {
          if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
          const tsText = match[1];
          const sec = parseTimeToSec(tsText);
          const a = document.createElement("a");
          a.className = "swb-ts-link";
          a.href = "#";
          a.setAttribute("data-sec", String(sec));
          a.textContent = `[${tsText}]`;
          frag.appendChild(a);
          last = regex.lastIndex;
        }
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    });

    // 3. Sync active file switch + refresh pre-episode warmup banner
    this.registerEvent(
      this.app.workspace.on("file-open", (file) => {
        this.cleanupReadingModeOnFileOpen(file);
        if (!file) return;
        this.activeVideoEl = null;
        this.activeVideoPath = null;
        this.activeOnlinePlayer = null;
        this.syncFileOnly(file);
        this.notifyCompanionViews(true);
      })
    );

    // 4. Insert Timestamp command
    this.addCommand({
      id: "insert-video-timestamp",
      name: "Insert current video timestamp",
      hotkeys: [{ modifiers: ["Ctrl", "Alt"], key: "t" }],
      callback: async () => {
        let sec = 0;
        if (this.activeVideoEl) {
          sec = this.activeVideoEl.currentTime || 0;
        } else if (this.activeOnlinePlayer && this.activeOnlinePlayer.webview && this.activeOnlinePlayer.webview.isConnected) {
          const st = await this.readWebviewPlaybackState(this.activeOnlinePlayer.webview);
          if (st && st.currentTime > 0) sec = st.currentTime;
        }
        this.insertTimestamp(sec);
      }
    });

    // 5. Ask AI about selected text (Ctrl+Shift+Q)
    this.addCommand({
      id: "ask-ai-selection",
      name: "Ask AI Companion about selected text",
      hotkeys: [{ modifiers: ["Ctrl", "Shift"], key: "q" }],
      callback: () => {
        const sel = this.getValidNoteSelection();
        if (!sel) {
          new Notice("请先在笔记正文中划选一段文字");
          return;
        }
        this.askAiAboutSelection(sel.text, "explain");
      }
    });

    // 6. Floating selection toolbar for pure-text reading
    this.initSelectionPopover();

    // 7. Track reading scroll position for pure-text lessons
    this.initReadingScrollTracker();
  }

  /* ==================== DASHBOARD DATA SCAN & RENDERER ==================== */
  readJsonWorkbench(filename, fallback) {
    try {
      const base = this.getVaultBasePath();
      if (!base) return fallback;
      const p = path.join(base, ".workbench", filename);
      if (!fs.existsSync(p)) return fallback;
      return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
    } catch (_) {
      return fallback;
    }
  }

  writeJsonWorkbench(filename, data) {
    try {
      const base = this.getVaultBasePath();
      if (!base) return;
      const dir = path.join(base, ".workbench");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, filename), JSON.stringify(data, null, 2), "utf8");
    } catch (_) {}
  }

  readPlaybackMap() {
    return this.readJsonWorkbench("playback.json", {});
  }

  savePlaybackPosition(filePath, sec, dur, title, course) {
    if (!filePath || sec < 1) return;
    const now = Date.now();
    if (now - this.lastPlaybackSaveTs < 1500) return;
    this.lastPlaybackSaveTs = now;
    const map = this.readPlaybackMap();
    map[filePath] = {
      sec: Number(sec.toFixed(1)),
      dur: Number((dur || 0).toFixed(1)),
      title: title || path.basename(filePath, ".md"),
      course: course || "",
      updatedAt: new Date().toISOString()
    };
    this.writeJsonWorkbench("playback.json", map);
    this.recordActivity(title || path.basename(filePath, ".md"), `播至 ${formatTime(sec)}`);
  }

  recordActivity(label, action) {
    const day = todayStr();
    const act = this.readJsonWorkbench("activity.json", {});
    if (!Array.isArray(act[day])) act[day] = [];
    const entry = `${label}（${action}）`;
    const idx = act[day].findIndex((x) => x.startsWith(`${label}（`));
    if (idx !== -1) act[day][idx] = entry;
    else act[day].unshift(entry);
    act[day] = act[day].slice(0, 8);
    this.writeJsonWorkbench("activity.json", act);
  }

  scanStudyVault() {
    const files = this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith("01_Courses/"));
    const playback = this.readPlaybackMap();
    const activity = this.readJsonWorkbench("activity.json", {});
    const courseMap = new Map();

    const ensureCourse = (id) => {
      if (!courseMap.has(id)) {
        courseMap.set(id, {
          id,
          title: id,
          kind: "knowledge",
          modality: "video",
          accent: "teal",
          status: "active",
          overviewPath: `01_Courses/${id}/00_课程总览.md`,
          lessons: []
        });
      }
      return courseMap.get(id);
    };

    for (const file of files) {
      const fm = this.getFrontmatter(file);
      const segs = file.path.split("/");
      const folderCourse = segs[1];
      if (!folderCourse) continue;
      const cid = fm.course || folderCourse;
      const c = ensureCourse(cid);

      if (fm.type === "course" || file.basename === "00_课程总览") {
        c.title = fm.title || c.title;
        c.kind = fm.kind || (fm.modality === "text" ? "skill" : c.kind);
        c.modality = fm.modality || c.modality;
        c.accent = fm.accent || c.accent;
        c.status = fm.status === "paused" ? "paused" : (fm.status === "completed" ? "completed" : "active");
        c.overviewPath = file.path;
      } else if (fm.type === "episode" || fm.type === "lesson") {
        const status = normalizeStatus(fm.status);
        const blindspots = Array.isArray(fm.blindspots) ? fm.blindspots.filter((x) => String(x || "").trim()) : [];
        const practiceTask = String(fm.practice_task || "").trim();
        const practiceDone = Boolean(fm.practice_done);
        const pb = playback[file.path] || null;

        c.lessons.push({
          filePath: file.path,
          basename: file.basename,
          courseId: cid,
          episodeId: fm.episode_id || fm.lesson_id || file.basename,
          title: fm.title || file.basename,
          modality: fm.modality || c.modality,
          status,
          lastStudied: fm.last_studied ? String(fm.last_studied).slice(0, 10) : "",
          duration: fm.duration || "",
          v11Dir: fm.v11_dir || "",
          blindspots,
          practiceTask,
          practiceDone,
          playback: pb
        });
      }
    }

    const allCourses = Array.from(courseMap.values()).map((c) => {
      c.lessons.sort((a, b) => a.basename.localeCompare(b.basename, "zh-CN", { numeric: true }));
      c.total = c.lessons.length;
      c.mastered = c.lessons.filter((l) => l.status === "mastered").length;
      c.practice = c.lessons.filter((l) => l.status === "practice").length;
      c.watching = c.lessons.filter((l) => l.status === "watching").length;
      c.nextLesson = c.lessons.find((l) => l.status === "watching")
        || c.lessons.find((l) => l.status === "practice")
        || c.lessons.find((l) => l.status === "todo")
        || c.lessons[0]
        || null;
      return c;
    });

    const activeCourses = allCourses.filter((c) => c.status !== "paused");
    const pausedCourses = allCourses.filter((c) => c.status === "paused");

    const practices = [];
    const blindspots = [];
    const continueCandidates = [];

    for (const c of activeCourses) {
      for (const l of c.lessons) {
        if (l.practiceTask) {
          practices.push({
            filePath: l.filePath,
            courseId: c.id,
            courseTitle: c.title,
            episodeId: l.episodeId,
            task: l.practiceTask,
            done: l.practiceDone || l.status === "mastered"
          });
        }
        for (const bText of l.blindspots) {
          blindspots.push({
            filePath: l.filePath,
            courseId: c.id,
            courseTitle: c.title,
            episodeId: l.episodeId,
            text: String(bText),
            lastStudied: l.lastStudied
          });
        }
        if (l.status !== "mastered") {
          const ts = (l.playback && l.playback.updatedAt)
            ? Date.parse(l.playback.updatedAt)
            : (l.lastStudied ? Date.parse(l.lastStudied) : 0);
          continueCandidates.push({ course: c, lesson: l, score: ts + (l.status === "watching" ? 1e12 : 0) });
        }
      }
    }

    continueCandidates.sort((a, b) => b.score - a.score);
    const continueItem = continueCandidates[0] || null;

    // 7-day learning pulse
    const days = lastNDays(7);
    const dayCounts = {};
    for (const d of days) dayCounts[d] = (activity[d] || []).length;
    for (const c of allCourses) {
      for (const l of c.lessons) {
        if (l.lastStudied && dayCounts[l.lastStudied] !== undefined) {
          dayCounts[l.lastStudied] += 1;
        }
      }
    }
    const recentLogs = (activity[todayStr()] || []).slice(0, 4);

    return {
      allCourses,
      activeCourses,
      pausedCourses,
      practices,
      blindspots,
      continueItem,
      pulse: { days, dayCounts, recentLogs }
    };
  }

  scheduleDashboardRefresh() {
    clearTimeout(this.dashboardRefreshTimer);
    this.dashboardRefreshTimer = setTimeout(() => {
      for (const el of Array.from(this.dashboardContainers)) {
        if (!el || !el.isConnected) {
          this.dashboardContainers.delete(el);
          continue;
        }
        this.renderDashboardInto(el);
      }
    }, 250);
  }

  async openLessonAt(filePath, seekSec = null, autoplay = false) {
    const file = this.app.vault.getAbstractFileByPath(filePath);
    if (!file) {
      new Notice(`找不到文件：${filePath}`);
      return;
    }
    if (seekSec !== null && seekSec > 0) {
      this.pendingSeek = { path: filePath, sec: seekSec, autoplay };
    }
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(file);
  }

  renderDashboardInto(container) {
    container.empty();
    const data = this.scanStudyVault();
    const root = container.createDiv({ cls: "swb-dash-root" });

    // Top tiny utility bar
    const topBar = root.createDiv({ cls: "swb-dash-topbar" });
    topBar.createSpan({ cls: "swb-dash-brand", text: "🎓 学习工作台 · 驾驶舱" });
    const topActions = topBar.createDiv({ cls: "swb-dash-actions" });
    const btnImport = topActions.createEl("button", { cls: "swb-mini-btn swb-mini-primary", text: "📥 导入" });
    btnImport.addEventListener("click", () => {
      new StudyImportModal(this.app, this).open();
    });
    const btnRefresh = topActions.createEl("button", { cls: "swb-mini-btn", text: "🔄 刷新看板" });
    btnRefresh.addEventListener("click", () => {
      this.renderDashboardInto(container);
      new Notice("看板已刷新");
    });

    // === ZONE 1: Hero Action Strip ===
    const zone1 = root.createDiv({ cls: "swb-dash-zone1" });

    // Left Hero Continue Card
    const hero = zone1.createDiv({ cls: "swb-dash-card swb-dash-hero" });
    if (data.continueItem) {
      const { course, lesson } = data.continueItem;
      const pb = lesson.playback;
      const sec = pb ? pb.sec : 0;
      const dur = pb && pb.dur ? pb.dur : (parseTimeToSec(lesson.duration || "") || 0);
      const pct = lesson.modality === "video"
        ? (dur > 0 ? Math.min(100, Math.round((sec / dur) * 100)) : (lesson.status === "practice" ? 85 : 0))
        : (pb && pb.scrollRatio ? Math.min(100, Math.round(pb.scrollRatio * 100)) : (lesson.status === "practice" ? 85 : 0));

      const topRow = hero.createDiv({ cls: "swb-hero-head" });
      const meta = topRow.createDiv();
      meta.createDiv({ cls: "swb-kicker", text: `🚀 继续学习 · ${course.title}` });
      meta.createEl("h2", { cls: "swb-hero-title", text: `${lesson.episodeId} · ${lesson.title}` });

      let subText = lesson.modality === "video"
        ? (sec > 2 ? `停在 ${formatTime(sec)}${dur ? " / " + formatTime(dur) : ""} · 点主按钮自动续播` : "准备开始观看 · 随时暂停向右侧 AI 伴读提问")
        : (pb && pb.scrollRatio > 0.05
            ? `上次读到${pb.heading ? "「" + pb.heading + "」" : ""}（${pct}%）· 划选任意句子即可呼出 AI 伴读`
            : "纯文本精读课 · 划选任意句子自动浮出「💬 问 AI」伴读条");
      if (lesson.modality === "video" && sec > 2 && lesson.v11Dir) {
        const shots = getSurroundingShots(lesson.v11Dir, sec, 12);
        const curShot = shots.find((s) => s.isCurrent) || shots[0];
        if (curShot) subText = `停在 ${formatTime(sec)} · 上一句：「${curShot.text.slice(0, 42)}…」`;
      }
      meta.createDiv({ cls: "swb-muted-line", text: subText });
      if (pct > 0) topRow.createSpan({ cls: "swb-pct-pill", text: `${pct}%` });

      const progWrap = hero.createDiv({ cls: "swb-hero-prog" });
      const progBar = progWrap.createDiv({ cls: "swb-prog-track" });
      const fill = progBar.createDiv({ cls: "swb-prog-fill" });
      fill.style.width = `${Math.max(4, pct)}%`;

      const actRow = hero.createDiv({ cls: "swb-hero-actions" });
      const primaryLabel = lesson.modality === "video" && sec > 2
        ? `▶ 继续从 ${formatTime(sec)} 播放`
        : (lesson.modality === "text" && pb && pb.scrollRatio > 0.05
            ? `📖 继续阅读 (${pct}%)`
            : `▶ 进入 ${lesson.episodeId}`);
      const btnGo = actRow.createEl("button", { cls: "swb-dash-btn-primary", text: primaryLabel });
      btnGo.addEventListener("click", () => {
        if (lesson.modality === "text" && pb && pb.scrollRatio > 0.05) {
          this.openLessonAtScroll(lesson.filePath, pb.scrollRatio);
        } else {
          this.openLessonAt(lesson.filePath, sec > 2 ? sec : null, true);
        }
      });

      const btnClosure = actRow.createEl("button", { cls: "swb-dash-btn-secondary", text: "🏁 本课收尾" });
      btnClosure.addEventListener("click", async () => {
        await this.openLessonAt(lesson.filePath);
        await this.activateCompanionView();
        const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_COMPANION)[0];
        if (leaf && leaf.view) leaf.view.startLessonClosure();
      });
    } else {
      hero.createDiv({ cls: "swb-kicker", text: "🚀 全部进度已清空" });
      hero.createEl("h2", { cls: "swb-hero-title", text: "太稳了！所有在学课程都已掌握 🎉" });
    }

    // Right 2-Min Guilt-Free Warmup Card
    const warmup = zone1.createDiv({ cls: "swb-dash-card swb-dash-warmup" });
    const wHead = warmup.createDiv({ cls: "swb-card-head" });
    wHead.createSpan({ cls: "swb-card-title", text: "🔥 2 分钟无痛热身" });
    const top2 = data.blindspots.slice(0, 2);
    wHead.createSpan({ cls: "swb-pill", text: top2.length ? `今日 ${top2.length} 条` : "已清空 ✨" });

    warmup.createDiv({
      cls: "swb-muted-line",
      text: "零逾期红字。哪怕停学两周回来，这里永远只推最值得过一遍的 1–2 个真盲点。"
    });

    const wList = warmup.createDiv({ cls: "swb-warmup-items" });
    if (!top2.length) {
      wList.createDiv({ cls: "swb-success-line", text: "今天没有待消盲点，直接开新课吧 ✨" });
    } else {
      for (const b of top2) {
        const row = wList.createDiv({ cls: "swb-warmup-row" });
        row.createSpan({ cls: "swb-warmup-row-txt", text: `• ${b.text}` });
        const qBtn = row.createEl("button", { cls: "swb-link-btn", text: "考我" });
        qBtn.addEventListener("click", () => this.launchBlindspotQuiz(b));
      }
    }

    const btnWarm = warmup.createEl("button", {
      cls: "swb-dash-btn-secondary swb-full-btn",
      text: top2.length ? "💬 唤起右侧 AI 开始 2 分钟热身" : "✨ 全部盲点已清零"
    });
    btnWarm.disabled = top2.length === 0;
    btnWarm.addEventListener("click", () => {
      if (top2[0]) this.launchBlindspotQuiz(top2[0]);
    });

    // === ZONE 2: Two-Column Workspace ===
    const zone2 = root.createDiv({ cls: "swb-dash-zone2" });

    // Left: Active Courses Grid
    const leftCol = zone2.createDiv({ cls: "swb-dash-left" });
    const cHead = leftCol.createDiv({ cls: "swb-sec-head" });
    cHead.createSpan({ cls: "swb-sec-title", text: "📚 在学课程（主力轨道）" });
    const legend = cHead.createDiv({ cls: "swb-legend" });
    legend.innerHTML = `<span><i class="swb-dot swb-seg-mastered"></i>已稳</span><span><i class="swb-dot swb-seg-practice"></i>待转化</span><span><i class="swb-dot swb-seg-todo"></i>未开始</span>`;

    const grid = leftCol.createDiv({ cls: "swb-courses-grid" });
    for (const c of data.activeCourses) {
      const card = grid.createDiv({ cls: "swb-course-card" });
      card.createDiv({ cls: `swb-course-accent swb-accent-${c.accent || "teal"}` });
      const body = card.createDiv({ cls: "swb-course-body" });

      const metaRow = body.createDiv({ cls: "swb-course-meta" });
      const kindBadge = c.kind === "skill"
        ? (c.modality === "video" ? "🛠️ 实操视频" : "📖 实操图文")
        : (c.modality === "video" ? "🎬 知识视频" : "📖 知识图文");
      metaRow.createSpan({ cls: "swb-pill", text: kindBadge });
      metaRow.createSpan({ cls: "swb-mono-muted", text: `${c.mastered}/${c.total} 已稳` });

      body.createDiv({ cls: "swb-course-title", text: c.title });

      const bCount = c.lessons.reduce((s, l) => s + l.blindspots.length, 0);
      const pCount = c.lessons.filter((l) => l.practiceTask && !l.practiceDone && l.status !== "mastered").length;
      const statusHint = pCount > 0
        ? `待动手实操 ${pCount} 项`
        : (bCount > 0 ? `留有 ${bCount} 条盲点待消解` : (c.practice > 0 ? `待转化 ${c.practice} 课` : "节奏很稳，继续推进"));
      body.createDiv({ cls: "swb-muted-line", text: statusHint });

      // 3-segment progress bar
      const segTrack = body.createDiv({ cls: "swb-seg-track" });
      const total = Math.max(1, c.total);
      const mPct = Math.round((c.mastered / total) * 100);
      const pPct = Math.round(((c.practice + c.watching) / total) * 100);
      const tPct = Math.max(0, 100 - mPct - pPct);
      if (mPct > 0) segTrack.createDiv({ cls: "swb-seg-mastered" }).style.width = `${mPct}%`;
      if (pPct > 0) segTrack.createDiv({ cls: "swb-seg-practice" }).style.width = `${pPct}%`;
      if (tPct > 0) segTrack.createDiv({ cls: "swb-seg-todo" }).style.width = `${tPct}%`;

      const foot = body.createDiv({ cls: "swb-course-foot" });
      if (c.nextLesson) {
        const nextPb = c.nextLesson.playback;
        const nextText = nextPb && nextPb.sec > 2
          ? `▶ 继续 ${c.nextLesson.episodeId} (${formatTime(nextPb.sec)})`
          : `▶ ${c.nextLesson.episodeId}`;
        const btnNext = foot.createEl("button", { cls: "swb-dash-btn-secondary", text: nextText });
        btnNext.addEventListener("click", () => this.openLessonAt(c.nextLesson.filePath, nextPb ? nextPb.sec : null, false));
      }
      const btnOverview = foot.createEl("button", { cls: "swb-link-btn", text: "课程总览 →" });
      btnOverview.addEventListener("click", () => this.openLessonAt(c.overviewPath));
    }

    if (data.pausedCourses.length) {
      const details = leftCol.createEl("details", { cls: "swb-paused-box" });
      details.createEl("summary", { text: `暂搁课程（不占日常注意力 · ${data.pausedCourses.length} 门）` });
      const pWrap = details.createDiv({ cls: "swb-paused-items" });
      for (const pc of data.pausedCourses) {
        const b = pWrap.createEl("button", { cls: "swb-mini-btn", text: pc.title });
        b.addEventListener("click", () => this.openLessonAt(pc.overviewPath));
      }
    }

    // Right: Conversion Panel (Hands-on Practices + Blindspot Pool)
    const rightCol = zone2.createDiv({ cls: "swb-dash-right" });

    // Hands-on practice card
    const pracCard = rightCol.createDiv({ cls: "swb-dash-card" });
    const pHead = pracCard.createDiv({ cls: "swb-card-head" });
    pHead.createSpan({ cls: "swb-card-title", text: "🔧 待动手实操（转化区）" });
    const openPracCount = data.practices.filter((p) => !p.done).length;
    pHead.createSpan({ cls: "swb-pill", text: `${openPracCount} 项` });
    pracCard.createDiv({ cls: "swb-muted-line", text: "技能课不进背诵卡，亲手做完直接打勾过关。" });

    const pList = pracCard.createDiv({ cls: "swb-list-stack" });
    if (!data.practices.length) {
      pList.createDiv({ cls: "swb-muted-line", text: "暂无待实操任务，看完实操课点「🏁 本课收尾」自动生成。" });
    } else {
      for (const p of data.practices) {
        const row = pList.createEl("label", { cls: `swb-prac-row ${p.done ? "is-done" : ""}` });
        const cb = row.createEl("input", { attr: { type: "checkbox" } });
        cb.checked = p.done;
        cb.addEventListener("change", async () => {
          const checked = cb.checked;
          const file = this.app.vault.getAbstractFileByPath(p.filePath);
          if (file) {
            await this.app.fileManager.processFrontMatter(file, (fm) => {
              fm.practice_done = checked;
              fm.status = checked ? "mastered" : "practice";
              fm.last_studied = todayStr();
            });
            this.recordActivity(p.episodeId, checked ? "实操过关" : "退回待实操");
            new Notice(checked ? `✅ 实操验收通过！「${p.episodeId}」已升为 mastered` : `已退回待实操`);
            this.scheduleDashboardRefresh();
          }
        });
        const info = row.createDiv({ cls: "swb-prac-info" });
        info.createDiv({ cls: "swb-prac-tag", text: `${p.episodeId} · ${p.courseTitle.slice(0, 14)}` });
        info.createDiv({ cls: "swb-prac-task", text: p.task });
      }
    }

    // Blindspot Pool card
    const blindCard = rightCol.createDiv({ cls: "swb-dash-card" });
    const bHead = blindCard.createDiv({ cls: "swb-card-head" });
    bHead.createSpan({ cls: "swb-card-title", text: "🎯 真盲点池（最多显示 5 条）" });
    bHead.createSpan({ cls: "swb-pill", text: `${data.blindspots.length} 条` });
    blindCard.createDiv({ cls: "swb-muted-line", text: "只留真卡住的点；点「考我」用新场景检验，答通即自动划掉。" });

    const bList = blindCard.createDiv({ cls: "swb-list-stack" });
    if (!data.blindspots.length) {
      bList.createDiv({ cls: "swb-success-line", text: "当前所有盲点都已消解 🎉" });
    } else {
      for (const b of data.blindspots.slice(0, 5)) {
        const row = bList.createDiv({ cls: "swb-blind-row" });
        const info = row.createDiv({ cls: "swb-blind-info" });
        info.createDiv({ cls: "swb-blind-txt", text: b.text });
        info.createDiv({ cls: "swb-blind-meta", text: `${b.episodeId} · ${b.courseTitle.slice(0, 16)}` });
        const btnQuiz = row.createEl("button", { cls: "swb-mini-btn", text: "考我" });
        btnQuiz.addEventListener("click", () => this.launchBlindspotQuiz(b));
      }
    }

    // === ZONE 3: 7-Day Learning Pulse ===
    const zone3 = root.createDiv({ cls: "swb-dash-card swb-dash-pulse" });
    const pLeft = zone3.createDiv({ cls: "swb-pulse-left" });
    pLeft.createSpan({ cls: "swb-card-title", text: "🗓️ 最近 7 天学习脉搏" });
    const dots = pLeft.createDiv({ cls: "swb-pulse-dots" });
    let activeDays = 0;
    for (const d of data.pulse.days) {
      const cnt = data.pulse.dayCounts[d] || 0;
      if (cnt > 0) activeDays++;
      const cell = dots.createSpan({
        cls: `swb-pulse-dot ${cnt >= 3 ? "lv-3" : (cnt >= 1 ? "lv-1" : "lv-0")}`,
        attr: { title: `${d}：${cnt > 0 ? "已学习" : "休息"}` }
      });
      cell.setAttr("aria-label", d);
    }
    pLeft.createSpan({ cls: "swb-muted-line", text: `本周活跃 ${activeDays} 天` });

    const pRight = zone3.createDiv({ cls: "swb-pulse-right" });
    pRight.setText(
      data.pulse.recentLogs.length
        ? `今日足迹：${data.pulse.recentLogs.join(" · ")}`
        : "打开任意课程开始今天的第一小步 ✨"
    );
  }

  async launchBlindspotQuiz(item) {
    await this.activateCompanionView();
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_COMPANION)[0];
    if (leaf && leaf.view) {
      leaf.view.triggerBlindspotQuiz(item);
    }
  }

  /* ==================== HELPERS & AGENT TOOLS ==================== */
  ensureSharpenSvg() {
    if (document.getElementById("swb-svg-filters")) return;
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("id", "swb-svg-filters");
    svg.setAttribute("style", "position:absolute;width:0;height:0;pointer-events:none;");
    svg.innerHTML = `
      <defs>
        <filter id="swb-sharpen-light">
          <feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 -0.22 0 -0.22 1.88 -0.22 0 -0.22 0"/>
        </filter>
        <filter id="swb-sharpen-strong">
          <feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 -0.45 0 -0.45 2.8 -0.45 0 -0.45 0"/>
        </filter>
      </defs>`;
    document.body.appendChild(svg);
  }

  getWorkspaceRoot() {
    if (this.settings && this.settings.workspaceRoot && fs.existsSync(this.settings.workspaceRoot)) {
      return this.settings.workspaceRoot;
    }
    return deriveWorkspaceRoot(this.getVaultBasePath());
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    const root = deriveWorkspaceRoot(this.getVaultBasePath());
    if (!this.settings.workspaceRoot || !fs.existsSync(this.settings.workspaceRoot)) {
      this.settings.workspaceRoot = root;
    }
    if (!this.settings.skillsDir || !fs.existsSync(this.settings.skillsDir)) {
      this.settings.skillsDir = path.join(this.settings.workspaceRoot, ".agents", "skills");
    }
    if (!this.settings.envFallbackPath || !fs.existsSync(this.settings.envFallbackPath)) {
      const candidates = [
        path.join(this.settings.workspaceRoot, ".env"),
        path.join(this.settings.workspaceRoot, "learning-lab-v2", ".env")
      ];
      const hit = candidates.find((p) => fs.existsSync(p));
      if (hit) this.settings.envFallbackPath = hit;
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  getResolvedLLMConfig() {
    const env = parseEnvFile(this.settings.envFallbackPath);
    const apiKey = this.settings.apiKey || env.DEEPSEEK_API_KEY || env.OPENAI_API_KEY || "";
    const apiBaseUrl = (this.settings.apiBaseUrl || env.LLM_BASE_URL || "https://api.deepseek.com/v1").replace(/\/+$/, "");
    const model = this.settings.model || env.LLM_MODEL || "deepseek-chat";
    const source = this.settings.apiKey ? "插件设置" : (env.DEEPSEEK_API_KEY ? "learning-lab-v2/.env" : "未设置");
    return { apiKey, apiBaseUrl, model, source };
  }

  async activateCompanionView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_COMPANION)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE_COMPANION, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  notifyCompanionViews(includeWarmup = false) {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_COMPANION)) {
      if (leaf.view) {
        if (typeof leaf.view.refreshContextPill === "function") leaf.view.refreshContextPill();
        if (includeWarmup && typeof leaf.view.refreshWarmupBanner === "function") leaf.view.refreshWarmupBanner();
      }
    }
  }

  getLiveContext() {
    return this.readJsonWorkbench("live-context.json", null);
  }

  isSafeWorkspacePath(targetPath) {
    const resolved = path.resolve(targetPath).toLowerCase();
    const root = path.resolve(this.getWorkspaceRoot()).toLowerCase();
    return resolved.startsWith(root);
  }

  async executeAgentTool(name, args) {
    try {
      if (name === "read_local_file") {
        const p = args.file_path || "";
        if (!this.isSafeWorkspacePath(p)) return `错误：仅允许读取工作区 ${this.getWorkspaceRoot()} 内的文件`;
        if (!fs.existsSync(p)) return `文件不存在: ${p}`;
        const maxChars = Number(args.max_chars) || 6000;
        const content = fs.readFileSync(p, "utf8");
        return content.length > maxChars ? content.slice(0, maxChars) + "\n...(已截断)" : content;
      }
      if (name === "list_local_dir") {
        const p = args.dir_path || this.getWorkspaceRoot();
        if (!this.isSafeWorkspacePath(p)) return `错误：仅允许浏览工作区 ${this.getWorkspaceRoot()} 内的目录`;
        if (!fs.existsSync(p)) return `目录不存在: ${p}`;
        const entries = fs.readdirSync(p, { withFileTypes: true }).slice(0, 60);
        return entries.map((e) => (e.isDirectory() ? `[DIR] ${e.name}` : e.name)).join("\n");
      }
      if (name === "append_to_active_note") {
        const ok = await this.appendToActiveNote(args.markdown || "");
        return ok ? "已成功写入当前 Obsidian 笔记" : "写入失败：当前未打开可编辑的 Markdown 笔记";
      }
      if (name === "update_note_progress") {
        const file = this.app.workspace.getActiveFile();
        const ok = await this.updateNoteProgressByFile(file, args.status, args.last_studied);
        return ok ? `已更新进度为 status=${args.status || "(未改)"}` : "更新失败：未找到当前笔记";
      }
      if (name === "save_lesson_closure") {
        const file = (args.file_path && this.app.vault.getAbstractFileByPath(args.file_path))
          || this.app.workspace.getActiveFile();
        if (!file) return "失败：未找到目标笔记文件";
        if (args.summary_markdown) {
          await this.appendToNoteFile(file, args.summary_markdown);
        }
        const cappedBlindspots = Array.isArray(args.blindspots)
          ? args.blindspots.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
          : null;
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          if (args.status) fm.status = normalizeStatus(args.status);
          fm.last_studied = todayStr();
          if (cappedBlindspots !== null) fm.blindspots = cappedBlindspots;
          if (typeof args.practice_task === "string") {
            fm.practice_task = args.practice_task.trim();
            if (args.practice_task.trim()) fm.practice_done = false;
          }
        });
        this.recordActivity(file.basename, `本课收尾→${args.status || "已记录"}`);
        this.scheduleDashboardRefresh();
        return `已保存本课收尾到 ${file.path}（status=${args.status || "不变"}，盲点数=${cappedBlindspots ? cappedBlindspots.length : "不变"}）`;
      }
      if (name === "resolve_blindspot") {
        const file = args.file_path ? this.app.vault.getAbstractFileByPath(args.file_path) : this.app.workspace.getActiveFile();
        if (!file) return `失败：找不到笔记 ${args.file_path}`;
        const needle = String(args.blindspot_text || "").trim().toLowerCase();
        let removedText = null;
        let promoted = false;
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          const list = Array.isArray(fm.blindspots) ? fm.blindspots : [];
          const kept = [];
          for (const item of list) {
            const s = String(item || "").trim();
            const sl = s.toLowerCase();
            if (!removedText && needle && (sl === needle || sl.includes(needle) || needle.includes(sl.slice(0, 8)))) {
              removedText = s;
            } else {
              kept.push(s);
            }
          }
          fm.blindspots = kept;
          fm.last_studied = todayStr();
          const hasUnfinishedPractice = Boolean(String(fm.practice_task || "").trim()) && !fm.practice_done;
          if (removedText && kept.length === 0 && !hasUnfinishedPractice && normalizeStatus(fm.status) !== "mastered") {
            fm.status = "mastered";
            promoted = true;
          }
        });
        if (!removedText) return `未在 ${file.path} 的 blindspots 中找到匹配项`;
        this.recordActivity(file.basename, promoted ? "盲点清零→已稳" : "消解 1 条盲点");
        this.scheduleDashboardRefresh();
        return promoted
          ? `已划掉盲点「${removedText}」，本课盲点已清零，自动升为 mastered！`
          : `已划掉盲点「${removedText}」，看板已同步更新。`;
      }
      return `未知工具: ${name}`;
    } catch (err) {
      return `工具执行异常: ${err.message}`;
    }
  }

  async appendToActiveNote(markdown) {
    const file = this.app.workspace.getActiveFile();
    return this.appendToNoteFile(file, markdown);
  }

  async appendToNoteFile(file, markdown) {
    if (!file || !markdown) return false;
    const content = await this.app.vault.read(file);
    const ctx = this.getLiveContext();
    const stamp = (ctx && ctx.modality === "video" && ctx.currentTimeFormatted) ? `[${ctx.currentTimeFormatted}] ` : "";
    const block = `\n\n### ${stamp}AI 伴读记录 (${todayStr()})\n\n${markdown.trim()}\n`;

    const marker = "## 🤖 AI 伴读与随堂自测";
    const idx = content.indexOf(marker);
    let updated;
    if (idx !== -1) {
      const nextH2 = content.indexOf("\n## ", idx + marker.length);
      if (nextH2 !== -1) updated = content.slice(0, nextH2) + block + content.slice(nextH2);
      else updated = content + block;
    } else {
      updated = content + `\n\n${marker}\n` + block;
    }
    await this.app.vault.modify(file, updated);
    this.recordActivity(file.basename, "沉淀伴读笔记");
    return true;
  }

  async updateNoteProgressByFile(file, status, lastStudied) {
    if (!file) return false;
    const day = lastStudied || todayStr();
    await this.app.fileManager.processFrontMatter(file, (fm) => {
      if (status) fm.status = normalizeStatus(status);
      fm.last_studied = day;
    });
    this.recordActivity(file.basename, `状态→${status || "已学"}`);
    this.scheduleDashboardRefresh();
    return true;
  }

  async insertTimestamp(sec, sourcePath) {
    const stamp = `[${formatTime(sec)}] `;
    try {
      const file = (sourcePath && this.app.vault.getAbstractFileByPath(sourcePath))
        || this.app.workspace.getActiveFile();
      if (file) {
        const content = await this.app.vault.read(file);
        const line = `- ${stamp}`;
        const marker = "## 📝 看片笔记";
        const idx = content.indexOf(marker);
        let updated;
        if (idx !== -1) {
          const nextSep = content.indexOf("\n---", idx + marker.length);
          const nextH2 = content.indexOf("\n## ", idx + marker.length);
          let insertPos = content.length;
          if (nextSep !== -1 && nextH2 !== -1) insertPos = Math.min(nextSep, nextH2);
          else if (nextSep !== -1) insertPos = nextSep;
          else if (nextH2 !== -1) insertPos = nextH2;
          const before = content.slice(0, insertPos).replace(/\n-\s*$/, "");
          updated = before + `\n${line}\n` + content.slice(insertPos);
        } else {
          updated = content.trimEnd() + `\n\n${line}\n`;
        }
        await this.app.vault.modify(file, updated);
        try { if (navigator.clipboard) await navigator.clipboard.writeText(stamp); } catch (_) {}
        new Notice(`已插入时间戳 ${stamp.trim()} 到「看片笔记」`);
        return;
      }
      const view = this.app.workspace.activeEditor;
      if (view && view.editor) {
        view.editor.replaceSelection(stamp);
        new Notice(`已插入时间戳 ${stamp.trim()}`);
      } else {
        new Notice("未找到当前笔记文件，无法插入时间戳");
      }
    } catch (err) {
      console.error("[study-workbench-bridge] insertTimestamp error:", err);
      new Notice(`插入时间戳失败：${err.message}`);
    }
  }

  getVaultBasePath() {
    if (this.app.vault.adapter && typeof this.app.vault.adapter.getBasePath === "function") {
      return this.app.vault.adapter.getBasePath();
    }
    return null;
  }

  getFrontmatter(file) {
    if (!file) return {};
    const cache = this.app.metadataCache.getFileCache(file);
    return (cache && cache.frontmatter) ? cache.frontmatter : {};
  }

  writeContextFile(payload) {
    this.writeJsonWorkbench("live-context.json", payload);
    this.notifyCompanionViews(false);
  }

  syncOnlineTimestamp(sourcePath, originalUrl, sec, framePath = null, saveBreakpoint = true, durationOverride = 0, paused = true) {
    const file = (sourcePath && this.app.vault.getAbstractFileByPath(sourcePath))
      || this.app.workspace.getActiveFile();
    const fm = this.getFrontmatter(file);
    const formatted = formatTime(sec);
    const dur = durationOverride > 0 ? Number(durationOverride.toFixed(2)) : (parseTimeToSec(fm.duration || "") || 0);
    const base = this.getVaultBasePath();
    const payload = {
      activeFile: file ? file.path : null,
      activeFileAbs: (file && base) ? path.join(base, file.path) : null,
      course: fm.course || null,
      episodeId: fm.episode_id || fm.lesson_id || null,
      title: fm.title || (file ? file.basename : null),
      modality: "video",
      videoPath: originalUrl || fm.video_path || null,
      v11Dir: fm.v11_dir || null,
      sourcePath: fm.source_path || null,
      currentTimeSec: Number((Number(sec) || 0).toFixed(2)),
      currentTimeFormatted: formatted,
      durationSec: dur,
      paused: Boolean(paused),
      currentFramePath: framePath || (base ? path.join(base, ".workbench", "frames", "current.jpg") : null),
      updatedAt: new Date().toISOString()
    };
    this.writeContextFile(payload);
    if (saveBreakpoint && file && sec > 1) {
      this.savePlaybackPosition(file.path, sec, payload.durationSec, payload.title, payload.course);
    }
    this.statusBarEl.setText(`🌐 ${formatted} ${paused ? "⏸" : "▶"} 已同步`);
  }

  getElectronSession() {
    try {
      const req = window.require || require;
      try {
        const remote = req("@electron/remote");
        if (remote && remote.session) return remote.session;
      } catch (_) {}
      try {
        const electron = req("electron");
        if (electron && electron.remote && electron.remote.session) return electron.remote.session;
        if (electron && electron.session) return electron.session;
      } catch (_) {}
    } catch (_) {}
    return null;
  }

  async ensureBiliSessionCookies() {
    const ckPath = resolveBiliCookiesPath(this.getWorkspaceRoot(), this.getVaultBasePath());
    const cookies = parseBiliCookiesFile(ckPath);
    if (!cookies.length) return { injected: false, count: 0 };
    try {
      const stat = fs.statSync(ckPath);
      if (this.biliCookiesMtime && stat.mtimeMs === this.biliCookiesMtime) {
        return { injected: true, count: cookies.length };
      }
      const electronSession = this.getElectronSession();
      if (!electronSession || typeof electronSession.fromPartition !== "function") {
        return { injected: false, count: cookies.length };
      }
      const ses = electronSession.fromPartition(BILI_PARTITION);
      const exp = Math.floor(Date.now() / 1000) + 86400 * 180;
      for (const c of cookies) {
        await ses.cookies.set({
          url: "https://www.bilibili.com",
          name: c.name,
          value: c.value,
          domain: c.domain || ".bilibili.com",
          path: c.path || "/",
          secure: true,
          httpOnly: c.name === "SESSDATA",
          sameSite: "no_restriction",
          expirationDate: exp
        });
      }
      this.biliCookiesMtime = stat.mtimeMs;
      return { injected: true, count: cookies.length };
    } catch (_) {
      return { injected: false, count: cookies.length };
    }
  }

  async injectBiliCookiesViaDocument(webview, cookies) {
    try {
      if (!webview || !cookies || !cookies.length) return false;
      const safeList = cookies.map((c) => ({ name: c.name, value: c.value }));
      const script = `(() => {
        if (!/bilibili\\.com$/i.test(location.hostname)) return false;
        const list = ${JSON.stringify(safeList)};
        for (const c of list) {
          document.cookie = c.name + "=" + c.value + "; domain=.bilibili.com; path=/; max-age=15552000; SameSite=None; Secure";
        }
        return list.length > 0;
      })()`;
      return Boolean(await webview.executeJavaScript(script, false));
    } catch (_) {
      return false;
    }
  }

  async checkBiliWebviewLogin(webview, onlineTagEl, badgeEl) {
    try {
      if (!webview || !webview.isConnected) return { isLogin: false, uname: "" };
      const res = await webview.executeJavaScript(`(async () => {
        try {
          const r = await fetch("https://api.bilibili.com/x/web-interface/nav", { credentials: "include" });
          const j = await r.json();
          return { isLogin: Boolean(j && j.data && j.data.isLogin), uname: (j && j.data && j.data.uname) || "" };
        } catch (_) {
          return { isLogin: false, uname: "" };
        }
      })()`, false);
      const info = res || { isLogin: false, uname: "" };
      if (onlineTagEl) {
        if (info.isLogin) {
          onlineTagEl.setText("✅ B站已登录");
          onlineTagEl.addClass("swb-online-tag-ok");
          onlineTagEl.removeClass("swb-online-tag-warn");
          onlineTagEl.title = info.uname ? `已登录 B 站：${info.uname}` : "B 站登录态已同步";
        } else {
          onlineTagEl.setText("⚠️ B站未登录");
          onlineTagEl.addClass("swb-online-tag-warn");
          onlineTagEl.removeClass("swb-online-tag-ok");
          onlineTagEl.title = "点击「🖥️ 网页模式」扫码登录，或配置工作区 tools/bili-cookies.txt";
        }
      }
      if (!info.isLogin && badgeEl) {
        badgeEl.setText("点「网页模式」可登录");
      }
      return info;
    } catch (_) {
      return { isLogin: false, uname: "" };
    }
  }

  async autoEnterBiliWebFullscreen(webview) {
    try {
      if (!webview || !webview.isConnected) return;
      await webview.executeJavaScript(`(() => {
        if (window.__swbAutoFullStarted) return;
        window.__swbAutoFullStarted = true;
        let tries = 0;
        const timer = setInterval(() => {
          tries += 1;
          const btn = document.querySelector(".bpx-player-ctrl-web");
          const box = document.querySelector(".bpx-player-container");
          const isFull = Boolean(
            (box && box.getAttribute("data-screen") === "web") ||
            (btn && btn.classList.contains("bpx-state-entered"))
          );
          if (isFull) {
            document.documentElement.style.overflow = "hidden";
            clearInterval(timer);
            return;
          }
          if (btn) {
            btn.click();
            document.documentElement.style.overflow = "hidden";
            clearInterval(timer);
            return;
          }
          if (tries >= 40) clearInterval(timer);
        }, 350);
      })()`, false);
    } catch (_) {}
  }

  async setBiliWebviewFullscreen(webview, wantFull) {
    try {
      if (!webview || !webview.isConnected) return null;
      return await webview.executeJavaScript(`(() => {
        const btn = document.querySelector(".bpx-player-ctrl-web");
        const box = document.querySelector(".bpx-player-container");
        const isFull = Boolean(
          (box && box.getAttribute("data-screen") === "web") ||
          (btn && btn.classList.contains("bpx-state-entered"))
        );
        if (btn && isFull !== ${Boolean(wantFull)}) {
          btn.click();
          document.documentElement.style.overflow = ${Boolean(wantFull)} ? "hidden" : "";
          return ${Boolean(wantFull)};
        }
        document.documentElement.style.overflow = isFull ? "hidden" : "";
        return isFull;
      })()`, false);
    } catch (_) {
      return null;
    }
  }

  async readWebviewPlaybackState(webview) {
    try {
      if (!webview || !webview.isConnected) return null;
      return await webview.executeJavaScript(`(() => {
        const parseT = (s) => {
          if (!s) return 0;
          const p = s.trim().split(":").map(Number);
          if (p.some(isNaN)) return 0;
          return p.length === 3 ? p[0]*3600 + p[1]*60 + p[2] : (p.length === 2 ? p[0]*60 + p[1] : 0);
        };
        const v = document.querySelector("video");
        let cur = (v && isFinite(v.currentTime)) ? v.currentTime : 0;
        let dur = (v && isFinite(v.duration) && v.duration > 0) ? v.duration : 0;
        if (!cur) {
          const curEl = document.querySelector(".bpx-player-ctrl-time-current");
          if (curEl) cur = parseT(curEl.textContent);
        }
        if (!dur) {
          const durEl = document.querySelector(".bpx-player-ctrl-time-duration");
          if (durEl) dur = parseT(durEl.textContent);
        }
        const paused = v ? Boolean(v.paused) : true;
        const box = document.querySelector(".bpx-player-container");
        const btn = document.querySelector(".bpx-player-ctrl-web");
        const isWebFull = Boolean(
          (box && box.getAttribute("data-screen") === "web") ||
          (btn && btn.classList.contains("bpx-state-entered"))
        );
        return { currentTime: cur, duration: dur, paused, isWebFull };
      })()`, false);
    } catch (_) {
      return null;
    }
  }

  async pauseBiliWebview(webview) {
    try {
      if (!webview || !webview.isConnected || typeof webview.executeJavaScript !== "function") return false;
      return Boolean(await webview.executeJavaScript(`(() => {
        const v = document.querySelector("video");
        if (v && !v.paused) {
          v.pause();
          return true;
        }
        return false;
      })()`, false));
    } catch (_) {
      return false;
    }
  }

  getReadingModeTargets(el) {
    const targets = new Set();
    if (el && el.closest) {
      const viewContent = el.closest(".view-content");
      if (viewContent) {
        viewContent.querySelectorAll(".markdown-preview-view, .markdown-source-view.mod-cm6")
          .forEach((node) => targets.add(node));
      }
      const directPreview = el.closest(".markdown-preview-view");
      const directSource = el.closest(".markdown-source-view.mod-cm6");
      if (directPreview) targets.add(directPreview);
      if (directSource) targets.add(directSource);
    }
    return Array.from(targets);
  }

  attachReadingModeToggle({ wrap, toolbar, sourcePath, onEnterReadingMode, onCleanup, ctx }) {
    wrap.dataset.sourcePath = sourcePath || "";

    const readingTag = toolbar.createSpan({ cls: "swb-reading-tag", text: "📖 纯文本精读模式" });
    if (toolbar.firstChild !== readingTag) {
      toolbar.insertBefore(readingTag, toolbar.firstChild);
    }

    const btnReading = toolbar.createEl("button", {
      cls: "swb-btn swb-btn-reading",
      text: "📖 纯文本模式",
      attr: { title: "收起视频，切换为居中 740px 纯文本精读排版" }
    });

    let isReadingMode = false;
    const appliedTargets = new Set();

    const clearAppliedTargets = () => {
      for (const target of appliedTargets) {
        target.classList.remove("swb-reading-mode");
      }
      appliedTargets.clear();
      for (const target of this.getReadingModeTargets(wrap)) {
        target.classList.remove("swb-reading-mode");
      }
    };

    const applyReadingMode = (enable) => {
      isReadingMode = Boolean(enable);
      wrap.classList.toggle("is-reading-mode", isReadingMode);
      btnReading.setText(isReadingMode ? "🎬 展开视频" : "📖 纯文本模式");
      btnReading.setAttr(
        "title",
        isReadingMode ? "恢复完整宽度与视频播放器" : "收起视频，切换为居中 740px 纯文本精读排版"
      );

      if (isReadingMode) {
        if (typeof onEnterReadingMode === "function") {
          try { onEnterReadingMode(); } catch (_) {}
        }
        for (const target of this.getReadingModeTargets(wrap)) {
          target.classList.add("swb-reading-mode");
          appliedTargets.add(target);
        }
      } else {
        clearAppliedTargets();
      }
    };

    btnReading.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      applyReadingMode(!isReadingMode);
    });

    if (ctx && typeof ctx.addChild === "function") {
      const child = new MarkdownRenderChild(wrap);
      child.onunload = () => {
        clearAppliedTargets();
        if (typeof onCleanup === "function") {
          try { onCleanup(); } catch (_) {}
        }
      };
      ctx.addChild(child);
    }

    return { btnReading, applyReadingMode };
  }

  cleanupReadingModeOnFileOpen(file) {
    if (file) {
      this.app.workspace.iterateAllLeaves((leaf) => {
        if (!leaf || !leaf.view || !leaf.view.containerEl) return;
        const leafFile = leaf.view.file;
        if (leafFile && leafFile.path === file.path) {
          leaf.view.containerEl.querySelectorAll(".swb-reading-mode").forEach((node) => {
            const vc = node.closest(".view-content") || node;
            const activeWrap = vc.querySelector(".swb-player-wrap.is-reading-mode");
            if (!activeWrap || activeWrap.dataset.sourcePath !== file.path) {
              node.classList.remove("swb-reading-mode");
            }
          });
        }
      });
    }
    document.querySelectorAll(".swb-reading-mode").forEach((node) => {
      const vc = node.closest(".view-content") || node;
      if (!vc.querySelector(".swb-player-wrap.is-reading-mode")) {
        node.classList.remove("swb-reading-mode");
      }
    });
  }

  async seekBiliWebview(webview, sec, play = true) {
    try {
      if (!webview || !webview.isConnected) return false;
      const target = Math.max(0, Number(sec) || 0);
      return Boolean(await webview.executeJavaScript(`(async () => {
        for (let i = 0; i < 20; i++) {
          const v = document.querySelector("video");
          if (v && v.readyState >= 1) {
            v.currentTime = ${target};
            if (${Boolean(play)}) v.play().catch(() => {});
            return true;
          }
          await new Promise((r) => setTimeout(r, 400));
        }
        const v = document.querySelector("video");
        if (v) {
          v.currentTime = ${target};
          if (${Boolean(play)}) v.play().catch(() => {});
          return true;
        }
        return false;
      })()`, false));
    } catch (_) {
      return false;
    }
  }

  async captureWebviewFrame(webview) {
    try {
      const base = this.getVaultBasePath();
      if (!base || !webview || typeof webview.capturePage !== "function") return null;
      const img = await webview.capturePage();
      if (!img || (typeof img.isEmpty === "function" && img.isEmpty())) return null;
      let outImg = img;
      if (typeof img.getSize === "function" && typeof img.resize === "function") {
        const sz = img.getSize();
        if (sz && sz.width > 1280) outImg = img.resize({ width: 1280 });
      }
      const buf = typeof outImg.toJPEG === "function" ? outImg.toJPEG(85) : outImg.toPNG();
      const framesDir = path.join(base, ".workbench", "frames");
      if (!fs.existsSync(framesDir)) fs.mkdirSync(framesDir, { recursive: true });
      const outPath = path.join(framesDir, "current.jpg");
      fs.writeFileSync(outPath, buf);
      return outPath;
    } catch (err) {
      console.error("[study-workbench-bridge] webview capturePage error:", err);
      return null;
    }
  }

  runSpawnAsync(cmd, args, { stdinText, onStderrLine, onStdoutLine, allowNonZeroExit = false } = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd, args, {
        windowsHide: true,
        env: {
          ...process.env,
          PYTHONUTF8: "1",
          PYTHONIOENCODING: "utf-8",
          STUDY_WORKBENCH_ROOT: this.getWorkspaceRoot(),
          STUDY_VAULT_ROOT: this.getVaultBasePath() || ""
        }
      });
      let stdout = "";
      let stderr = "";
      let errBuf = "";
      let outBuf = "";
      child.stdout.on("data", (chunk) => {
        const s = chunk.toString("utf8");
        stdout += s;
        if (onStdoutLine) {
          outBuf += s;
          const lines = outBuf.split(/\r?\n/);
          outBuf = lines.pop();
          for (const ln of lines) if (ln.trim()) onStdoutLine(ln.trim());
        }
      });
      child.stderr.on("data", (chunk) => {
        const s = chunk.toString("utf8");
        stderr += s;
        if (onStderrLine) {
          errBuf += s;
          const lines = errBuf.split(/\r?\n/);
          errBuf = lines.pop();
          for (const ln of lines) if (ln.trim()) onStderrLine(ln.trim());
        }
      });
      child.on("error", (err) => reject(err));
      child.on("close", (code) => {
        if (code === 0 || allowNonZeroExit) resolve({ code, stdout, stderr });
        else reject(new Error(stderr.trim().split(/\r?\n/).slice(-3).join(" | ") || `退出码 ${code}`));
      });
      if (typeof stdinText === "string" && child.stdin) {
        child.stdin.write(stdinText, "utf8");
        child.stdin.end();
      }
    });
  }

  async writeEpisodeTimelineAndSubs(file, v11Dir, segs, durationSec = 0) {
    if (!segs || !segs.length) return 0;
    const fm = this.getFrontmatter(file);
    const totalSec = durationSec || segs[segs.length - 1].end || 0;
    if (v11Dir) {
      const metaDir = path.join(v11Dir, "02_导演与时间轴");
      fs.mkdirSync(metaDir, { recursive: true });
      fs.writeFileSync(
        path.join(metaDir, "timeline.json"),
        JSON.stringify({
          episodeId: fm.episode_id || file.basename,
          title: fm.title || file.basename,
          bpm: 60,
          totalSec,
          shots: buildTimelineShotsFromSegs(segs)
        }, null, 2),
        "utf8"
      );
    }
    const content = await this.app.vault.read(file);
    const subLines = segs.map((s) => `- [${formatTime(s.start)}] ${s.text}`).join("\n");
    const marker = "## 📖 字幕与可点击时间轴";
    const idx = content.indexOf(marker);
    let updated = content;
    if (idx !== -1) {
      const nextH2 = content.indexOf("\n## ", idx + marker.length);
      const tail = nextH2 !== -1 ? content.slice(nextH2) : "";
      updated = content.slice(0, idx) + `${marker}\n\n${subLines}\n` + tail;
    } else {
      updated = content.trimEnd() + `\n\n---\n\n${marker}\n\n${subLines}\n`;
    }
    await this.app.vault.modify(file, updated);
    return segs.length;
  }

  async upgradeNoteToLocalVideo(file, mp4Path, originalUrl, segs, v11Dir, durationSec) {
    const content = await this.app.vault.read(file);
    let updated = content.replace(
      /(```study-video\r?\n)([^\r\n]+)(\r?\n```)/,
      (_m, p1, _p2, p3) => `${p1}${mp4Path}${p3}`
    );
    if (!segs || !segs.length) {
      updated = updated.replace(
        /（当前为🌐免下载在线直连模式[^）\r\n]*）/g,
        "（已转为本地高清 MP4，支持 GPU 锐化、AI 自动截帧与断点续播；如需离线时间轴字幕，点上方「🎙️ 生成字幕」即可。）"
      );
    }
    if (updated !== content) {
      await this.app.vault.modify(file, updated);
    }
    if (segs && segs.length) {
      await this.writeEpisodeTimelineAndSubs(file, v11Dir, segs, durationSec);
    }
    await this.app.fileManager.processFrontMatter(file, (fm) => {
      fm.video_path = mp4Path.replace(/\\/g, "/");
      if (originalUrl && !fm.source_url) fm.source_url = originalUrl;
    });
  }

  async downloadOnlineEpisodeToLocal(online, sourcePath, btnEl, badgeEl) {
    const file = (sourcePath && this.app.vault.getAbstractFileByPath(sourcePath))
      || this.app.workspace.getActiveFile();
    if (!file) {
      new Notice("未找到当前课程笔记文件");
      return;
    }
    const key = file.path;
    if (this.downloadingPaths.has(key)) {
      new Notice("本集正在下载中，请稍候...");
      return;
    }

    const base = this.getVaultBasePath();
    if (!base) {
      new Notice("无法获取本地 Vault 路径");
      return;
    }

    const fm = this.getFrontmatter(file);
    const course = fm.course || (file.parent ? file.parent.name : "misc");
    const epId = fm.episode_id || file.basename;
    const v11Dir = fm.v11_dir || path.join(base, "01_Courses", course, ".meta", epId);
    const wsRoot = this.getWorkspaceRoot();
    const outDir = path.join(resolveVideoCacheDir(wsRoot), course);
    fs.mkdirSync(outDir, { recursive: true });
    const pyExe = resolvePythonExe(wsRoot);

    this.downloadingPaths.add(key);
    if (btnEl) { btnEl.disabled = true; btnEl.setText("⏳ 下载高清中..."); }
    if (badgeEl) badgeEl.setText("⏳ 准备拉取高清流...");
    new Notice(`开始下载 ${epId} 高清视频到本地（已使用登录态）...`);

    try {
      let mp4Path = "";
      let resLabel = "";
      let durationSec = 0;
      let segs = [];

      if (online.provider === "bilibili") {
        const biliFetchPy = path.join(base, "_scripts", "bili_fetch.py");
        if (!fs.existsSync(biliFetchPy)) throw new Error(`找不到下载脚本: ${biliFetchPy}`);
        const { stdout } = await this.runSpawnAsync(
          pyExe,
          [biliFetchPy, "media", online.originalUrl, "--page", String(online.page || 1), "--out-dir", outDir, "--skip-existing"],
          {
            onStderrLine: (ln) => {
              const resM = ln.match(/\((\d+x\d+)\)/);
              if (resM && badgeEl) badgeEl.setText(`⏳ 下载 ${resM[1]}...`);
              else if (/remuxing/i.test(ln) && badgeEl) badgeEl.setText("⏳ PyAV 无损封装...");
              else if (/reusing/i.test(ln) && badgeEl) badgeEl.setText("⏳ 复用已有本地缓存...");
            }
          }
        );
        const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
        const info = JSON.parse(lines[lines.length - 1]);
        mp4Path = info.mp4;
        durationSec = Number(info.duration) || 0;
        resLabel = (info.width && info.height) ? `${info.width}×${info.height}` : "本地高清";

        // Best-effort fast official Bilibili subtitle fetch
        try {
          if (badgeEl) badgeEl.setText("⏳ 检查官方字幕...");
          const srtPath = path.join(outDir, `${epId}.srt`);
          const subRes = await this.runSpawnAsync(pyExe, [biliFetchPy, "subs", online.originalUrl, "--page", String(online.page || 1), "--out", srtPath]);
          const subLines = subRes.stdout.trim().split(/\r?\n/).filter(Boolean);
          const subInfo = subLines.length ? JSON.parse(subLines[subLines.length - 1]) : {};
          if (subInfo.cues > 0 && fs.existsSync(srtPath)) {
            segs = parseSrtText(fs.readFileSync(srtPath, "utf8"));
          }
        } catch (_) {}
      } else if (online.provider === "youtube") {
        if (badgeEl) badgeEl.setText("⏳ yt-dlp 拉取高清...");
        const outTpl = path.join(outDir, `${epId}.%(ext)s`);
        const ytdlpArgs = [
          "-m", "yt_dlp",
          "-f", "bv*[ext=mp4][height<=1080]+ba[ext=m4a]/b[ext=mp4]/b",
          "--merge-output-format", "mp4",
          "-o", outTpl,
          online.originalUrl
        ];
        const localFf = path.join(wsRoot, "tools", "ffmpeg.exe");
        if (fs.existsSync(localFf)) {
          ytdlpArgs.splice(2, 0, "--ffmpeg-location", localFf);
        }
        await this.runSpawnAsync(pyExe, ytdlpArgs);
        mp4Path = path.join(outDir, `${epId}.mp4`);
        resLabel = "本地高清";
      } else {
        throw new Error("暂仅支持 B 站和 YouTube 视频一键转本地");
      }

      if (!mp4Path || !fs.existsSync(mp4Path)) {
        throw new Error("下载完成但未找到生成的 MP4 文件");
      }

      await this.upgradeNoteToLocalVideo(file, mp4Path, online.originalUrl, segs, v11Dir, durationSec);
      this.recordActivity(epId, `转本地高清 ${resLabel}`);
      const subTip = segs.length ? `，并同步 ${segs.length} 条官方字幕` : "";
      new Notice(`✅ ${epId} 已切换为本地高清 (${resLabel})${subTip}！已保留全部笔记与进度`);
    } catch (err) {
      console.error("[study-workbench-bridge] downloadOnlineEpisodeToLocal error:", err);
      new Notice(`❌ 转本地高清失败：${err.message}`, 7000);
      if (btnEl) { btnEl.disabled = false; btnEl.setText("⬇️ 转本地高清"); }
      if (badgeEl) badgeEl.setText("下载失败，可重试");
    } finally {
      this.downloadingPaths.delete(key);
    }
  }

  async transcribeLocalEpisode(videoAbsPath, sourcePath, btnEl, badgeEl) {
    const file = (sourcePath && this.app.vault.getAbstractFileByPath(sourcePath))
      || this.app.workspace.getActiveFile();
    if (!file || !videoAbsPath || !fs.existsSync(videoAbsPath)) {
      new Notice("未找到本地视频文件");
      return;
    }
    const key = file.path;
    if (this.transcribingPaths.has(key)) {
      new Notice("本集正在离线识别字幕，请稍候...");
      return;
    }
    const base = this.getVaultBasePath();
    const fm = this.getFrontmatter(file);
    const course = fm.course || (file.parent ? file.parent.name : "misc");
    const epId = fm.episode_id || file.basename;
    const v11Dir = fm.v11_dir || (base ? path.join(base, "01_Courses", course, ".meta", epId) : null);
    const srtPath = path.join(path.dirname(videoAbsPath), `${epId}.srt`);

    this.transcribingPaths.add(key);
    if (btnEl) { btnEl.disabled = true; btnEl.setText("⏳ Whisper 识别中..."); }
    if (badgeEl) badgeEl.setText("⏳ 离线提取字幕（约 30-90s）...");
    new Notice(`开始用本地离线 Whisper 为 ${epId} 生成时间轴字幕...`);

    try {
      const wsRoot = this.getWorkspaceRoot();
      const pyExe = resolvePythonExe(wsRoot);
      const transcribePy = resolveTranscribePath(wsRoot);
      if (!transcribePy || !fs.existsSync(transcribePy)) throw new Error("找不到 tools/transcribe.py");
      await this.runSpawnAsync(pyExe, [transcribePy, videoAbsPath, "--model", "small", "--out", srtPath]);
      if (!fs.existsSync(srtPath)) throw new Error("未生成字幕文件");
      const segs = parseSrtText(fs.readFileSync(srtPath, "utf8"));
      if (!segs.length) throw new Error("字幕识别结果为空");
      await this.writeEpisodeTimelineAndSubs(file, v11Dir, segs);
      this.recordActivity(epId, `生成 ${segs.length} 条字幕`);
      new Notice(`✅ 已生成 ${segs.length} 条可点击字幕并同步给右侧 AI！`);
      if (btnEl) btnEl.remove();
    } catch (err) {
      console.error("[study-workbench-bridge] transcribeLocalEpisode error:", err);
      new Notice(`❌ 生成字幕失败：${err.message}`, 7000);
      if (btnEl) { btnEl.disabled = false; btnEl.setText("🎙️ 生成字幕"); }
      if (badgeEl) badgeEl.setText("字幕生成失败");
    } finally {
      this.transcribingPaths.delete(key);
    }
  }

  syncFileOnly(file) {
    const fm = this.getFrontmatter(file);
    const payload = {
      activeFile: file.path,
      activeFileAbs: this.getVaultBasePath() ? path.join(this.getVaultBasePath(), file.path) : null,
      course: fm.course || null,
      episodeId: fm.episode_id || fm.lesson_id || null,
      title: fm.title || file.basename,
      modality: fm.modality || "text",
      videoPath: fm.video_path || null,
      v11Dir: fm.v11_dir || null,
      sourcePath: fm.source_path || null,
      currentTimeSec: 0,
      currentTimeFormatted: "00:00",
      durationSec: 0,
      paused: true,
      updatedAt: new Date().toISOString()
    };
    this.writeContextFile(payload);
    this.statusBarEl.setText(`📖 ${payload.episodeId || file.basename} · 已同步`);
  }

  async captureActiveVideoFrame() {
    if (this.activeVideoEl && this.activeVideoPath) {
      return this.captureVideoFrame(this.activeVideoEl, this.activeVideoPath);
    }
    if (this.activeOnlinePlayer && this.activeOnlinePlayer.webview && this.activeOnlinePlayer.webview.isConnected) {
      return await this.captureWebviewFrame(this.activeOnlinePlayer.webview);
    }
    const ctx = this.getLiveContext();
    if (ctx && ctx.videoPath && !/^https?:\/\//i.test(ctx.videoPath)) {
      return this.captureFrameViaFfmpeg(ctx.videoPath, Number(ctx.currentTimeSec) || 0);
    }
    return null;
  }

  captureFrameViaFfmpeg(videoAbsPath, sec) {
    try {
      const base = this.getVaultBasePath();
      if (!base || !videoAbsPath || !fs.existsSync(videoAbsPath)) return null;
      const framesDir = path.join(base, ".workbench", "frames");
      if (!fs.existsSync(framesDir)) fs.mkdirSync(framesDir, { recursive: true });
      const outPath = path.join(framesDir, "current.jpg");
      const wsRoot = this.getWorkspaceRoot();
      const candidates = [
        path.join(wsRoot, "tools", "ffmpeg.exe"),
        path.join(wsRoot, "ffmpeg", "ffmpeg-9.0.2-essentials_build", "bin", "ffmpeg.exe"),
        "ffmpeg"
      ];
      const bin = candidates.find((c) => c === "ffmpeg" || fs.existsSync(c));
      execFileSync(bin, [
        "-y",
        "-ss", String(Math.max(0, Number(sec) || 0)),
        "-i", videoAbsPath,
        "-frames:v", "1",
        "-vf", "scale=1280:-1",
        "-q:v", "3",
        outPath
      ], { stdio: "ignore", windowsHide: true, timeout: 10000 });
      return fs.existsSync(outPath) ? outPath : null;
    } catch (err) {
      console.error("[study-workbench-bridge] ffmpeg capture error:", err);
      return null;
    }
  }

  captureVideoFrame(video, rawPath) {
    const base = this.getVaultBasePath();
    if (!base) return null;
    try {
      if (video && video.videoWidth && video.videoHeight) {
        const canvas = document.createElement("canvas");
        const maxW = 1280;
        const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        const b64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
        const framesDir = path.join(base, ".workbench", "frames");
        if (!fs.existsSync(framesDir)) fs.mkdirSync(framesDir, { recursive: true });
        const outPath = path.join(framesDir, "current.jpg");
        fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
        return outPath;
      }
    } catch (_) {}
    const videoAbs = rawPath || this.activeVideoPath;
    const sec = video ? (video.currentTime || 0) : 0;
    return this.captureFrameViaFfmpeg(videoAbs, sec);
  }

  syncContext(video, rawPath, force, badgeEl, framePath, sourcePath) {
    const now = Date.now();
    if (!force && now - this.lastWriteTs < 1000) return;
    this.lastWriteTs = now;

    const file = (sourcePath && this.app.vault.getAbstractFileByPath(sourcePath))
      || this.app.workspace.getActiveFile();
    const fm = this.getFrontmatter(file);
    const sec = Number((video.currentTime || 0).toFixed(2));
    const dur = Number((video.duration || 0).toFixed(2));
    const formatted = formatTime(sec);

    const payload = {
      activeFile: file ? file.path : null,
      activeFileAbs: (file && this.getVaultBasePath()) ? path.join(this.getVaultBasePath(), file.path) : null,
      course: fm.course || null,
      episodeId: fm.episode_id || fm.lesson_id || null,
      title: fm.title || (file ? file.basename : null),
      modality: "video",
      videoPath: rawPath || fm.video_path || null,
      v11Dir: fm.v11_dir || null,
      sourcePath: fm.source_path || null,
      currentTimeSec: sec,
      currentTimeFormatted: formatted,
      durationSec: dur,
      paused: Boolean(video.paused),
      currentFramePath: framePath || (this.getVaultBasePath() ? path.join(this.getVaultBasePath(), ".workbench", "frames", "current.jpg") : null),
      updatedAt: new Date().toISOString()
    };

    this.writeContextFile(payload);
    if (file && sec > 1) {
      this.savePlaybackPosition(file.path, sec, dur, payload.title, payload.course);
    }
    const stateIcon = video.paused ? "⏸" : "▶";
    this.statusBarEl.setText(`🎬 ${formatted} ${stateIcon} 已同步`);
    if (badgeEl) badgeEl.setText(`● 已同步 ${formatted}`);
  }

  async openLessonAtScroll(filePath, ratio) {
    await this.openLessonAt(filePath);
    setTimeout(() => {
      const scroller = document.querySelector(".workspace-leaf.mod-active .markdown-preview-view")
        || document.querySelector(".workspace-leaf.mod-active .cm-scroller");
      if (scroller && scroller.scrollHeight > scroller.clientHeight) {
        scroller.scrollTop = Math.round((scroller.scrollHeight - scroller.clientHeight) * ratio);
      }
    }, 280);
  }

  getValidNoteSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const text = sel.toString().trim();
    if (text.length < 2 || text.length > 1500) return null;
    const anchor = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (!anchor) return null;
    if (anchor.closest(".swb-chat-root") || anchor.closest(".swb-dash-host") || anchor.closest(".swb-sel-popover") || anchor.closest(".swb-player-wrap")) return null;
    if (!anchor.closest(".markdown-preview-view") && !anchor.closest(".cm-content")) return null;
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) return null;
    return { text, rect };
  }

  initSelectionPopover() {
    this.selPopoverEl = document.createElement("div");
    this.selPopoverEl.className = "swb-sel-popover swb-hidden";

    const btnAsk = document.createElement("button");
    btnAsk.className = "swb-sel-btn swb-sel-primary";
    btnAsk.textContent = "💬 问 AI";
    btnAsk.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = this.currentSelText;
      this.hideSelectionPopover();
      if (text) this.askAiAboutSelection(text, "explain");
    });

    const btnCounter = document.createElement("button");
    btnCounter.className = "swb-sel-btn";
    btnCounter.textContent = "💡 举反例";
    btnCounter.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = this.currentSelText;
      this.hideSelectionPopover();
      if (text) this.askAiAboutSelection(text, "example");
    });

    const btnNote = document.createElement("button");
    btnNote.className = "swb-sel-btn";
    btnNote.textContent = "📝 记批注";
    btnNote.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = this.currentSelText;
      this.hideSelectionPopover();
      if (text) this.saveSelectionExcerpt(text);
    });

    this.selPopoverEl.appendChild(btnAsk);
    this.selPopoverEl.appendChild(btnCounter);
    this.selPopoverEl.appendChild(btnNote);
    document.body.appendChild(this.selPopoverEl);

    let selTimer = null;
    const checkSelection = () => {
      clearTimeout(selTimer);
      selTimer = setTimeout(() => {
        const res = this.getValidNoteSelection();
        if (!res) {
          this.hideSelectionPopover();
          return;
        }
        this.currentSelText = res.text;
        this.selPopoverEl.classList.remove("swb-hidden");
        const popW = this.selPopoverEl.offsetWidth || 230;
        const popH = this.selPopoverEl.offsetHeight || 34;
        const left = Math.max(12, Math.min(window.innerWidth - popW - 12, res.rect.left + res.rect.width / 2 - popW / 2));
        const top = res.rect.top - popH - 10 > 12 ? res.rect.top - popH - 10 : res.rect.bottom + 10;
        this.selPopoverEl.style.left = `${Math.round(left)}px`;
        this.selPopoverEl.style.top = `${Math.round(top)}px`;
      }, 90);
    };

    this.registerDomEvent(document, "mouseup", checkSelection);
    this.registerDomEvent(document, "keyup", checkSelection);
    this.registerDomEvent(document, "mousedown", (e) => {
      if (this.selPopoverEl && !this.selPopoverEl.contains(e.target)) {
        this.hideSelectionPopover();
      }
    });
  }

  hideSelectionPopover() {
    if (this.selPopoverEl) this.selPopoverEl.classList.add("swb-hidden");
  }

  async askAiAboutSelection(selectedText, mode) {
    await this.activateCompanionView();
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_COMPANION)[0];
    if (!leaf || !leaf.view) return;
    const quoted = selectedText.length > 300 ? selectedText.slice(0, 300) + "…" : selectedText;
    const prompt = mode === "example"
      ? `我刚在正文里划出了这段话：\n> ${quoted}\n\n请用一句大白话类比 + 一个容易踩坑的反例帮我讲透它。`
      : `我刚在正文里划出了这段话，有点没吃透：\n> ${quoted}\n\n请结合当前讲义上下文（必要时核对底本）帮我讲透它的核心意思和作用。`;
    leaf.view.sendMessage(prompt, selectedText);
  }

  async saveSelectionExcerpt(selectedText) {
    const file = this.app.workspace.getActiveFile();
    if (!file) return;
    const content = await this.app.vault.read(file);
    const quoteBlock = `\n- **原文摘录**：> ${selectedText.replace(/\r?\n/g, " ")}\n  - 我的理解：\n`;
    const markers = ["## 📝 阅读批注", "## 📝 学习笔记", "## 📝 看片笔记"];
    let idx = -1;
    let markerLen = 0;
    for (const m of markers) {
      const i = content.indexOf(m);
      if (i !== -1) { idx = i; markerLen = m.length; break; }
    }
    let updated;
    if (idx !== -1) {
      const nextSep = content.indexOf("\n---", idx + markerLen);
      const nextH2 = content.indexOf("\n## ", idx + markerLen);
      let insertPos = content.length;
      if (nextSep !== -1 && nextH2 !== -1) insertPos = Math.min(nextSep, nextH2);
      else if (nextSep !== -1) insertPos = nextSep;
      else if (nextH2 !== -1) insertPos = nextH2;
      const before = content.slice(0, insertPos).replace(/\n-\s*$/, "");
      updated = before + quoteBlock + content.slice(insertPos);
    } else {
      updated = content.trimEnd() + `\n\n## 📝 阅读批注\n` + quoteBlock;
    }
    await this.app.vault.modify(file, updated);
    new Notice("已摘录到本页「阅读批注」区");
  }

  initReadingScrollTracker() {
    let scrollTimer = null;
    this.registerDomEvent(document, "scroll", (evt) => {
      const target = evt.target;
      if (!target || !target.classList || !target.classList.contains("markdown-preview-view")) return;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return;
        const fm = this.getFrontmatter(file);
        if (fm.modality !== "text" || (fm.type !== "lesson" && fm.type !== "episode")) return;
        const maxScroll = target.scrollHeight - target.clientHeight;
        if (maxScroll <= 120) return;
        const ratio = Math.max(0, Math.min(1, target.scrollTop / maxScroll));
        if (ratio < 0.04) return;

        // Detect nearest visible heading
        let heading = "";
        const hs = target.querySelectorAll("h2, h3");
        const topEdge = target.getBoundingClientRect().top + 80;
        for (const h of hs) {
          if (h.getBoundingClientRect().top <= topEdge) heading = (h.textContent || "").trim();
        }
        const map = this.readPlaybackMap();
        map[file.path] = {
          sec: 0,
          dur: 0,
          scrollRatio: Number(ratio.toFixed(3)),
          heading,
          title: fm.title || file.basename,
          course: fm.course || "",
          modality: "text",
          updatedAt: new Date().toISOString()
        };
        this.writeJsonWorkbench("playback.json", map);
        this.recordActivity(fm.lesson_id || file.basename, `读至 ${Math.round(ratio * 100)}%`);
      }, 600);
    }, true);
  }

  onunload() {
    if (this.selPopoverEl && this.selPopoverEl.parentNode) {
      this.selPopoverEl.parentNode.removeChild(this.selPopoverEl);
    }
    document.querySelectorAll(".swb-reading-mode").forEach((node) => {
      node.classList.remove("swb-reading-mode");
    });
  }
};
