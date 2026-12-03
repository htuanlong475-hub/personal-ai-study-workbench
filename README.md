# Personal AI Study Workbench · 个人 AI 学习工作台（工作台总版本号 v4.0）

> 一套打通 **「原始资料全格式导入 → 云端 AI / 本地四路智能加工 → 无损合入 Obsidian 知识库与驾驶舱 → 多学科教学动画生成」** 的一体化学伴工作台。
>
> **关于两条版本号的区分**：**v4.0** 指的是整套「学习工作台（采集 + 知识库 + Obsidian 控制台）」大版本（由 `v3.0 → v3.5 → v4.0` 演进）；其中的**云端 AI 动画视频产线**已从早期的 **`V11 V5.0 / V5.1` 单科包**进一步重构升级为当前 **[study-video-studio](study-video-studio/)**（三科独立包 + GSAP 3.15 + 零散文电影化架构），能力已高于早年 V5.0，并非倒退。

---

## 一、三步端到端工作流（专为云端 AI + Obsidian 设计）

```text
[1. 原始资料导入]             [2. 云端 AI 四路加工]              [3. 知识库无损落地]
pipeline/intake.py     ──▶    AGENTS.md (GitHub 总入口)   ──▶   pipeline/receive.mjs
PDF/PPTX/DOCX/EPUB/URL        ├─ 01_video_triage (15s速读)       + Obsidian 驾驶舱「📥 导入」
B站/YouTube/抖音/本地MP4       ├─ 02_external_video (3秒直连)     ├─ _inbox/ (速读笔记)
自动抽文 + 扫描检测 + 关键帧    ├─ 03_text_and_concepts (≤5500字)  ├─ 01_Courses/ (保进度/保笔记)
                              └─ 04_video_studio (3科动画包)     └─ 02_Concepts/ (原子概念卡+索引)
```

### 给云端 AI 的标准启动词（直接复制发送）

把本仓库 GitHub 地址与你导出的资料（或 `pipeline/intake.py` 生成的 `source.md`）一起发给任意云端 AI（Claude / ChatGPT / Gemini / Codex）：

```text
请先读取仓库根目录的 `AGENTS.md`，按里面的「30 秒四路分诊规则」先判断下面这份资料应该走哪一条线，再只读取对应 `pipeline/specs/` 里的规范与模板。处理完成后，请按 `AGENTS.md` 第四步的 `===WB_FILE: study-vault/... ===` 多文件代码块（或 `.zip` 包）交还给我，方便我一键导入 Obsidian。
```

---

## 二、仓库全景结构

```text
personal-ai-study-workbench/
├── AGENTS.md / CLAUDE.md              # ★ 云端 AI 单一总指挥入口（先读 1 页分诊，按需深读）
├── package.json                       # 快捷 npm scripts (intake / receive / validate:text)
├── pipeline/                          # ★ 一体化「导入 → 分诊 → 接包 → 校验」引擎
│   ├── intake.py                      #   统一预处理器：PDF(扫描检测/OCR)/PPTX/DOCX/EPUB/URL/视频
│   ├── receive.mjs                    #   统一接收器：支持 .zip / 目录 / ===WB_FILE:===，保进度与笔记
│   ├── paths.py / paths.mjs           #   跨平台相对路径解析（零用户硬编码路径）
│   ├── requirements.txt               #   轻量采集依赖（扫描 OCR 另见 requirements-ocr.txt）
│   ├── adapters/                      #   doc_extract / web_extract / media_fetch / concept_cards
│   └── specs/                         #   01_video_triage / 02_external_video / 03_text_and_concepts / 04_video_studio
│
├── study-vault/                       # Obsidian 学习控制台与知识库
│   ├── 00_Dashboard/                  #   学习总览驾驶舱 + 系统全景活手册 v4.0
│   ├── 01_Courses/                    #   全 8 门双版/视频/实操课程
│   ├── 02_Concepts/                   #   跨课原子概念库 + 自动索引 00_概念索引.md
│   ├── _inbox/                        #   视频速读分诊收件箱
│   ├── _scripts/                      #   B站 PyAV 拉取 / 外部课直连 / V11入库 / 纯文本自动质检
│   ├── _templates/                    #   纯文本课 / 视频课标准模板
│   └── .obsidian/plugins/study-workbench-bridge/  # 自研插件（含驾驶舱「📥 导入」双模弹窗 & 流式 AI 伴读）
│
├── study-video-studio/                # 教学动画工厂（由 V11 V5.0/V5.1 演进升级：Core + 三科包 + dist/split）
├── .agents/skills/                    # 6 大工作台专属 Skills（含一体化调度 study-ingest）
├── tools/                             # 离线 Whisper 转写 (transcribe.py) & 抖音 CDP 适配器
├── exports/                           # 手机端离线阅读 + 对话版 AI 伴读资料包
└── sync_from_local.py                 # 一键增量同步、脱敏提交推送（--save）与安全回档（--restore）脚本
```

---

## 三、快速上手

### 1. 安装统一导入/接包依赖（Python 3.9+ & Node.js 20+）
```bash
pip install -r pipeline/requirements.txt
```
> 若本地需离线对纯扫描版 PDF 做文字 OCR，另装 `pip install -r pipeline/requirements-ocr.txt`；否则 `intake.py` 会自动导出扫描页 PNG，直接交给多模态云端 AI 识图即可。

### 2. 一键提取任意原始资料
```bash
python pipeline/intake.py "path/to/lecture.pdf"
python pipeline/intake.py "https://www.bilibili.com/video/BV..." --skip-download
python pipeline/intake.py "https://example.com/article"
```
输出干净的 `source.md` 与 `intake_manifest.json`（在 `video-cache/intake/<slug>/`），直接发给云端 AI。

### 3. 一键把云端 AI 成品导入 Obsidian 知识库
- **图形界面**：打开 Obsidian 首页驾驶舱 → 点右上角 **`📥 导入`** → 粘贴云端 AI 回复的多文件代码块（或选 `.zip`）→ 自动校验并无损合入，立即刷新课程卡片与盲点。
- **命令行**：
  ```bash
  node pipeline/receive.mjs --input handoff.zip
  # 或管道读取粘贴文本
  node pipeline/receive.mjs --stdin < handoff.txt
  ```

### 4. 配置 Obsidian 内置 AI 伴读与插件
- 用 Obsidian 打开 `study-vault/`，允许社区插件（`study-workbench-bridge` 等）。
- 将 `study-vault/.obsidian/plugins/study-workbench-bridge/data.example.json` 复制为 `data.json`，填入你的 OpenAI 兼容接口与 Key。

---

## 四、一键存档与安全回档（版本控制速查）

- **查看可用存档点**：`python sync_from_local.py --history`
- **改完一键同步 + 脱敏校验 + 提交 + 推送 GitHub**：
  ```bash
  python sync_from_local.py --save "本次修改说明"
  ```
- **安全回档任意文件或整套工作台（默认先预览，加 `--apply` 覆盖前自动备份原文件）**：
  ```bash
  python sync_from_local.py --restore <commit编号> --target "study-vault/.obsidian/plugins/study-workbench-bridge/main.js"
  python sync_from_local.py --restore <commit编号> --target "pipeline/" --apply
  ```

---

## 五、安全与公开仓库边界

- 本仓库通过 `.gitignore` 与 `sync_from_local.py` **严格拦截**：
  - 所有个人 API Key（`data.json` 脱敏为 `data.example.json`）、`.env`、B 站登录态 `bili-cookies.txt`、Obsidian `.workbench/` 本地运行态；
  - 私人/版权原始文档与音视频缓存（`video-cache/`、`*.pdf`、`*.mp4`、`*.pptx`、`*.docx`、`*.epub`、`*.wav` 等）。
