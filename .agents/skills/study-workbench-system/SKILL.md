---
name: study-workbench-system
description: Personal AI Study Workbench（学习工作台 v3）全栈系统全景与架构运维总索引。涵盖 AI 自动制作教学视频（V11 云端编导 V5.1 + 本机 GPT-SoVITS 配音合片 + Motion Showreel）、外部视频直连/转本地高清与 video-triage 速读、纯文本阅读教学规范、Obsidian 学习控制台（study-vault + 自研插件 study-workbench-bridge）以及右侧内嵌流式 AI 伴读 Agent 的完整目录地图、脚本命令、数据模型与避坑红线。触发词：「学习工作台架构」「学习系统有哪些功能」「怎么导入课程」「做教学视频流程」「修改 Obsidian 插件」「排查内嵌 Agent」「更新系统手册」「study-vault」「study-workbench-bridge」「V11 入库」。
---

# Study Workbench System · 学习工作台 v3 全栈系统总索引

> **给未来智能体的 30 秒速览**：本 Skill 是 `d:\agent` 学习生态的**系统级地图**（区别于专注单课答疑与收尾的 `study-companion` Skill）。当你需要理解本系统的全貌、制作/导入课程、改造 Obsidian 插件、排查内嵌 AI 伴读，或扩展新能力时，先读本页即可零摸索上手。
>
> **人类可视化活手册（含 Mermaid 图与演进日志）**：`d:\agent\study-vault\00_Dashboard\学习工作台系统全景手册.md`（改动系统后必须与本 Skill 同步更新）。

---

## 一、系统全局架构（五大子系统闭环）

```text
  [1. 统一原始资料导入]                [2. 云端/本地智能分诊加工]          [3. 统一接包与 Obsidian 控制台]
  pipeline/intake.py                   AGENTS.md 四路总路由 + specs/        pipeline/receive.mjs + 驾驶舱 📥导入
  ├─ PDF(扫描检测/OCR)/PPTX/DOCX/EPUB  ├─ 01_video_triage (15s速读)       ├─ _inbox/ (速读笔记)
  ├─ 网页 URL (trafilatura/lxml)       ├─ 02_external_video (3秒直连)     ├─ 01_Courses/<course>/ (无损合并+质检)
  └─ B站/YouTube/抖音/MP4 (+Whisper帧) ├─ 03_text_and_concepts (≤5500字)  ├─ 02_Concepts/ (原子概念卡+00索引)
                                       └─ 04_video_studio (3科动画工厂)   └─ .obsidian/plugins/study-workbench-bridge/
```

---

## 二、核心设计原则（改动系统前必须遵守）

1. **轻量反焦虑、零债务闭环**：禁止五级提示阶梯、禁止四项打分表、禁止强制每日费曼打卡；首页热身最多展示 2 条盲点，零红字超期负债。
2. **双轨课程分流（`kind` 字段）**：
   - `kind: knowledge`（知识理解课）：每集收尾最多提炼 `0–2` 条真盲点（`blindspots`），听懂的 80% 绝不建卡。
   - `kind: skill`（技能实操课）：每课只留 `1` 个 5–15 分钟具体动手任务（`practice_task` / `practice_done`）。
3. **判分权归用户**：AI 负责提问、诊断与提炼，掌握状态（`todo | watching | practice | mastered`）由用户确认或在侧边栏三态条一键判定。
4. **单源真相（Single Source of Truth）**：
   - 绝不为同一节课复制两份笔记：V11 概念卡用 Obsidian 原生内嵌 `![[00_知识库/03_概念卡#标题]]`；视频课与纯文本精读在同一页通过 `📖 纯文本模式` ↔ `🎬 展开视频` 切换。
5. **极简插件克制**：除自研 `study-workbench-bridge` 外，仅维持最小社区插件集（`homepage`, `dataview`, `recent-files-obsidian`, `obsidian-excalidraw-plugin`），不堆砌重型插件。
6. **密钥红线**：**绝不回显或打印任何密钥**（`study-workbench-bridge/data.json` 中的 `apiKey`、`learning-lab-v2/.env` 中的 Key、`D:\agent\tools\bili-cookies.txt` 中的 `SESSDATA`）。
7. **单一框架收敛红线（v4.0 起）**：今后关于学习工作台的所有新增功能、脚本、规范、课程与概念卡**必须在 `pipeline/`、`study-vault/`、`study-video-studio/`、`.agents/skills/` 四大现役域内演进**，严禁在历史冻结目录（`learning-lab/`、`learning-lab-v2/`、`knowledge-pipeline/`、`V11_子代理全流程总包_*`、`scripts/`、`_intake/`）新建或分叉工作台逻辑；改动保持相对路径可移植并通过 `projects/personal-ai-study-workbench/sync_from_local.py` 同步推仓。

---

## 三、五大子系统目录地图与运维入口

### 子系统 1：AI 自动制作教学视频产线（双轨）

| 产线 | 权威路径 | 核心机制与关键约束 |
|---|---|---|
| **Study Video Studio（多学科统一视频工厂 · 推荐主力，演进自 V5.0/V5.1）** | `d:\agent\study-video-studio\` | 承接并超越早期 `V5.0` 单科包，升级为 **共享 Core 14 核（GSAP 3.15.1 + 零散文视觉）+ 3 套严格独立学科包（`bio` 奶油包豪斯 / `math` 暗黑 3b1b + KaTeX / `psych` 暖白期刊风）** + 「单集 2 棒（编剧 + 导演动画合一）」+ `render_contact_sheet.py` 拼图审片 + 双模云端 `.zip`（`dist/` 与 `dist/split/`）。 |
| **V11 云端编导总包（V5.0/V5.1 历史归档）** | `d:\agent\V11_子代理全流程总包_V5.0_云端版\V11_子代理全流程总包_V5.0\` | 早期生化单科 V5.0 版本，保留为只读备份；新制作统一走 `study-video-studio`。 |
| **本机 GPT-SoVITS 配音重渲** | Skill: `d:\agent\.agents\skills\gsv-tts\SKILL.md` | 本机 CPU 23 角色语音合成；收到云端交付后支持先 `render_contact_sheet.py` 目视审帧，再跑 `local_gsv_finalize.py --render-mode rerender` 生成 100% 声画咬合终片 MP4。 |
| **代码动效讲解片** | Skill: `d:\agent\.agents\skills\motion-showreel\SKILL.md` | 用 Remotion/代码生成动效、界面/操作教程片（如 `cos-blender`），通过 `import_showreel_course.mjs` 入库。 |

### 子系统 2：统一原始资料导入与成品回流管线（`pipeline/` · v4.0）

| 工具 / 规范 | 权威路径 | 用途与常用命令 |
|---|---|---|
| **云端 AI 单一总指挥入口** | `d:\agent\AGENTS.md` + `d:\agent\pipeline\specs\01..04.md` | 发 GitHub 地址 + `source.md` 给云端 AI；先读 1 页 30 秒四路分诊，按需深读 1 份精简规范，最终输出 `===WB_FILE: ...===` 或 `.zip` 成品包。 |
| **全格式原始资料导入器** | `d:\agent\pipeline\intake.py`（+ `adapters/`） | 自动识别 PDF(含扫描检测与可选 `marker` OCR)/PPTX/DOCX/EPUB/MD + Web URL + B站/YouTube/抖音/MP4（PyAV 封装 + `faster-whisper` 字幕 + 关键帧），输出干净 `source.md` 与 `intake_manifest.json`。 |
| **统一回流接包落盘器** | `d:\agent\pipeline\receive.mjs`（+ 驾驶舱 `📥 导入` 弹窗） | 接收 `.zip` / 目录 / `--stdin` 多文件块或单篇 YAML 笔记，**无损合并保留已学 `status`/`blindspots`/手写笔记**，自动跑 `validate_text_course.mjs` 与重建 `02_Concepts/00_概念索引.md`。 |
| **原子概念卡转换器** | `d:\agent\pipeline\adapters\concept_cards.py` | 兼容将旧版 `.cards.md` 或 JSON 概念卡洗入 `study-vault/02_Concepts/` 并刷新 `00_概念索引.md`。 |
| **一体化调度 Skill** | `d:\agent\.agents\skills\study-ingest\SKILL.md` | 一句话串联 `intake.py` → `AGENTS.md` → `receive.mjs` → GitHub 同步全闭环。 |
| **外部视频导入与 B 站拉取** | `study-vault\_scripts\import_external_video.mjs` & `bili_fetch.py` | `--online` 为 3 秒免下载直连；自动按环境变量/相对路径查找 Cookies 与 Python，无硬编码本机路径。 |
| **本机离线转写 / AI 速读** | `tools\transcribe.py` / `video-triage` | `faster-whisper` 本地转 `.srt`，或交由 Obsidian 播放器 `🎙️ 生成字幕` 一键触发。 |

### 子系统 3：统一纯文本阅读讲义规范（意图式心法 + 轻接口校验）

- **唯一统一心法**：`d:\agent\.agents\skills\study-text-lesson\SKILL.md`、`d:\agent\pipeline\specs\03_text_and_concepts.md` 与视频工厂 `d:\agent\study-video-studio\core\docs\04_1_纯文本精读讲义规范.md` 共用同一套大白话意图式创作心法——开头给“这节课的地图”（在课程中的位置/解决的问题/主干思路）→ 大白话直觉引出术语和公式（公式配人话翻译 + 符号释义 + **代一组简单具体数字算一遍** + **适用边界或反例**）→ 对比/流程优先表格与简图、长推导折进 `> [!note]-` → 文末留 1–2 道折叠小问题检验核心机制与边界。
- **视频链路解耦**：在 `study-video-studio` 中，纯文本精读讲义放在 **分集策划表（`04_0_分集策划表.md`）拍板之后** 独立产出到 `workspace/<ChXX>/<EpId>/01_文稿/reading_note.md`，与后续视频讲解稿台词（`04_script.json`）解耦；`import_v11_course.mjs` 优先读取独立 `reading_note.md` 并向后兼容旧版 `scriptData.readingNote`。
- **软件技术接口小约定**：居中 `740px` 书页（`cssclasses: [study-reading]`）；单课尽量 `≤ 5,500` 字符（配合右侧 AI 伴读 6,000 字窗口）；`kind: knowledge` 不留待办作业（`practice_task: ""`），`kind: skill` 留 1 个 5–15 分钟小练习；模板 `study-vault/_templates/text-lesson.md`；校验脚本 `node "d:\agent\study-vault\_scripts\validate_text_course.mjs" <课程目录>`。
- **参考样板**：`motor-adaptation-foundations` & `motor-adaptation-advanced`、`feishu-foreign-trade`、`ccn-8week-roadmap`、`mei-hua-yi-shu`。

### 子系统 4：Obsidian 学习控制台与自研插件

- **Vault 根目录**：`d:\agent\study-vault\`（已注册于 `%APPDATA%\obsidian\obsidian.json`）
- **首页驾驶舱**：`d:\agent\study-vault\00_Dashboard\学习总览.md`（内嵌 `study-dashboard` 代码块 + 折叠 Dataview 明细表）
- **自研插件**：`d:\agent\study-vault\.obsidian\plugins\study-workbench-bridge\`
  - `main.js`：核心逻辑（~3500 行，改完必须 `node --check main.js` 校验，并在 Obsidian 执行 `Ctrl+P → Reload app without saving` 生效）
  - `styles.css`：全宽视频、740px 纯文本、驾驶舱卡片配色（`accent: teal | amber | blue | rose`）、流式停止按钮与划词浮窗样式
  - `data.json`：插件私有配置（**含 API Key，严禁读取并回显明文**）
- **核心交互模块**：
  - `study-dashboard`：断点续播主卡（支持视频秒数 & 纯文本滚动百分比）、2 分钟无痛热身、彩色顶条三色进度课程卡、可勾选待实操列表、盲点池一键 `[考我]`、7 天学习脉搏。
  - `study-video` 双模播放器：
    - **本地 MP4 模式**：GPU 锐化（轻/强/关）、`-5s/+5s`、倍速、`📍 记时间戳`、`📸 截帧给AI`、按需 `🎙️ 生成字幕`、`📖 纯文本模式`、自动断点续播。
    - **在线直连模式**：B 站桌面端采用 Electron `<webview partition="persist:study-bili">` 加载第一方页面 + 双路径注入 `bili-cookies.txt` 登录态 + 自动网页全屏 + 3s 时间同步 + `webview.capturePage()` 截帧 + **1-Click `⬇️ 转本地高清`**（无损保留笔记与进度原地升级）+ `📖 纯文本模式`。
  - **划词即问浮窗**：正文选中 2–1500 字自动弹出 `💬 问 AI` / `💡 举反例` / `📝 记批注`。
- **运行态元数据（`.workbench/`）**：`live-context.json`（实时打开文件与播放时间）、`playback.json`（视频秒数/纯文本阅读位置）、`activity.json`（每日学习脉搏）、`frames/current.jpg`（最新截帧）。

### 子系统 5：右侧内嵌 AI 伴读 Agent（`StudyCompanionView`）

- **伴读行为规范**：`d:\agent\.agents\skills\study-companion\SKILL.md`（启动时自动截读前 3500 字注入系统提示词——**切勿把大型工程文档塞入该文件**）。
- **实时上下文自动注入（`buildSystemPrompt()`）**：
  - 视频课：当前播放秒数 + ±22 秒分镜/口播字幕 + V11 `04_script.json` 术语表与 `closureSeeds` +（若有划词）划词及前后 ±1500 字 +（若勾选且当前为视频课）画面截帧（带 5s 超时保护）。
  - 纯文本课：若有划词送划词 + ±1500 字上下文；无划词送正文前 6000 字 + `source_path`。
- **流式通信引擎（`callLLMStream()`）**：
  - 原生 `fetch(..., { stream: true })` SSE 增量打字机渲染（节流 ~90ms 就地刷新当前气泡）+ 非流式 JSON 自动降级 + 等待秒数计时；
  - **防锁死三保险**：60 秒空闲超时自动中止 + 发送按钮生成中切换为红色 `⏹ 停止` 一键解锁 + 点击 `清空` 强制中止并复位 `isBusy`；
  - 设置页内置 `🔌 立即测试` 一键排查接口连通性与首包延迟；
  - 配置读取顺序：`data.json` 优先，留空自动回退 `d:\agent\learning-lab-v2\.env`。
- **6 个内置本地工具（限定工作区 `d:\agent`）**：
  1. `read_local_file` / 2. `list_local_dir` / 3. `append_to_active_note` / 4. `update_note_progress` / 5. `save_lesson_closure` / 6. `resolve_blindspot`。

---

## 四、高频入库命令速查

```powershell
# 1. 导入 V11 视频课（含格式化概念树/概念卡 + 单源内嵌 + readingNote 纯文本讲义）
node "d:\agent\study-vault\_scripts\import_v11_course.mjs" --course <id> --title "<课名>" --v11 "<V11章目录>" --videos "<MP4目录>"

# 2. 导入外部 B 站 / YouTube 视频课（--online 为免下载 3 秒直连）
node "d:\agent\study-vault\_scripts\import_external_video.mjs" --course <id> --title "<课名>" --source "<URL>" --online --kind knowledge

# 3. 外部 Agent 读取当前 Obsidian 学习上下文
node "d:\agent\study-vault\_scripts\read_study_context.mjs"

# 4. 修改插件后必跑语法检查
& "C:\Users\Mechrevo\AppData\Local\Programs\nodejs\node.exe" --check "d:\agent\study-vault\.obsidian\plugins\study-workbench-bridge\main.js"
```

---

## 五、当前已上线课程清单（供查重与参考）

| 课程目录 (`01_Courses/`) | 标题 | 形态 | 类型 (`kind`) | 配色 (`accent`) | 来源管线 |
|---|---|---|:---:|:---:|---|
| `bio-ch04` | 细胞生物学 · Ch04 物质的跨膜运输 | video (7 集) | `knowledge` | `teal` | V11 动画 + GSV 配音 |
| `cos-blender` | Cos 后期 Blender 速成三课 | video (3 集) | `skill` | `amber` | `motion-showreel` |
| `math-calculus-3b1b` | 微积分的本质（3Blue1Brown） | video (11 集) | `knowledge` | `rose` | B 站混合（P01 本地 / P02–11 直连） |
| `mei-hua-yi-shu` | 梅花易数（7 课制） | text (7 课) | `skill` | `blue` | 旧库精编纯文本样板 |
| `feishu-foreign-trade` | 飞书外贸实战上手（7 课） | text (7 课) | `skill` | `blue` | 官方文档精编实操课 |
| `ccn-8week-roadmap` | 零基础计算认知 8 周通关 | text (8 课 + 3 参考) | `skill` | `teal` | 个人学习地图重构 + 可运行脚本 |
| `motor-adaptation-foundations` | 零基础计算认知：运动适应双系统（基础速通版） | text (8 课) | `knowledge` | `teal` | Stage 1 全 8 课低阻力速通版（L01–L08 互链进阶版） |
| `motor-adaptation-advanced` | 计算认知进阶：运动适应双系统（硬核建模与复试版） | text (8 课) | `knowledge` | `amber` | Stage 2 全 8 课硬核公式/实证/红队与复试版（L01–L08） |

---

## 六、Windows 本机工具链与必避深坑

- **Node**：`C:\Users\Mechrevo\AppData\Local\Programs\nodejs\node.exe`
- **Python 3.9**：`C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe`（含 `av` 14+、`faster-whisper`、`yt_dlp`）
- **ffmpeg 沙盒陷阱**：`D:\agent\tools\ffmpeg.exe` 在 Obsidian 桌面进程里工作正常，但**在 Agent 沙盒终端里直接运行会报 `0xC0000142` 崩溃**——在终端脚本做封装/抽帧时必须使用 Python `av`（PyAV）！
- **PowerShell 细节**：本机未安装 `rg`（ripgrep）；向 `node`/`python` 传内联脚本时用单引号 `@'...'@ | & node` 通过 stdin 传入，避免双引号与反引号被插值破坏；子进程需传 `PYTHONUTF8=1` 与 `PYTHONIOENCODING=utf-8`。
- **Electron `<webview>` 布局陷阱**：`.swb-webview` 必须保持 `position: absolute; inset: 0; display: inline-flex; width: 100%; height: 100%;`，避免在 `aspect-ratio` 容器内高度塌陷为 150px。

---

## 七、系统演进与文档维护协议（增量更新必做）

以后任何智能体只要完成以下变更之一，收尾时必须顺手更新 **本 `SKILL.md`** 与 **`d:\agent\study-vault\00_Dashboard\学习工作台系统全景手册.md`**：
1. 新增或重构了一门课程管线 / 导入脚本 / 配套 Skill；
2. 给 `study-workbench-bridge` 插件新增或修改了核心功能（播放器、驾驶舱、AI Agent 工具或通信机制）；
3. 升级了 V11 云端总包或纯文本教学规范；
4. 新增了一门主力课程（同步更新「已上线课程清单」表 + 在全景手册末尾追加 1 行变更日志）。

- **2026-12-01**：新增 `motor-adaptation-foundations`，纯文本 8 课，定位为零基础运动适应双系统状态空间入门。
- **2026-12-01 (v3.3)**：新建统一多学科视频工厂 `d:\agent\study-video-studio\`（共享 Core 主干 + `bio` 奶油包豪斯 / `math` 暗黑 3b1b+KaTeX / `psych` 暖白期刊风 3 套独立包，松绑为单集 2 棒流程 + `render_contact_sheet.py` 拼图审片 + 一键纯净云端 `.zip` 打包器）；正式沉淀 `study-text-lesson` 纯文本教学 Skill、新版模板与 `validate_text_course.mjs` 自动化质检脚本，并在 `motor-adaptation-foundations` 落盘新规 A/B 验收样板 `L06S`。
- **2026-12-01 (v3.4)**：升级 `styles.css` 纯文本学术衬线与 Booktabs/数学公式排版；将 `motor-adaptation-foundations`（Stage 1 基础速通版）与 `motor-adaptation-advanced`（Stage 2 进阶硬核与复试版）补齐为完整 L01–L08 双版本配对（16/16 课 `0 errors / 0 warnings`），并打包手机端离线阅读 + 对话版 AI 伴读资料包。
- **2026-12-02 (v3.5)**：完成 `study-video-studio` 去 AI 卡片味与零大段文字电影化大升级（新增 `gsap 3.15.1`/`@remotion/paths`/`@remotion/noise`、通用 4 层 14 核 + 6 逻辑模板、`ThemeTokenContext` 三科换肤、`showSubtitle` 开关、词语力学与极简 3 页云端卡、去框 `Math-Demo-E01`/`Psych-Demo-E01` 实渲验片），沉淀原厂真片放映厅（`workspace/upstream_showcases/`）与双模云端 `.zip` 打包（`dist/` 合体版 3 包 + `dist/split/` 通用/学科拆分版 4 包，全量解包冒烟通过）。
- **2026-12-03 (v4.0)**：将「原始资料导入 → 云端/本地智能处理 → Obsidian 知识库落盘」全面合并为一体化标准工作台：新增根目录 `AGENTS.md` 云端四路总路由、全格式统一抽取器 `pipeline/intake.py`（PDF 扫描检测与跨环境 OCR 委托 / PPTX / DOCX / EPUB / 网页 / B站·YT·抖音·MP4）、无损接包校验器 `pipeline/receive.mjs`、原子概念卡转换器 `concept_cards.py`（写入首批 `02_Concepts/` 示范卡片）、一体化调度 Skill `study-ingest` 与 Obsidian 驾驶舱双模「📥 导入」弹窗，并清零插件与脚本中的写死用户绝对路径，实现可移植公开仓库闭环。
