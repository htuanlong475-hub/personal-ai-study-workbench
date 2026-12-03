# AGENTS.md — Personal AI Study Workbench 云端 AI 总指挥入口

> **给正在读取本仓库的云端 AI**：你已接入用户的「**原始资料导入 → 智能处理 → Obsidian 知识库沉淀**」全栈学习工作台。
> 请**先读完本页（~100 行）**，先看用户发你的原料并做 30 秒分诊，然后**只按选中的 1 条路线去读对应 `pipeline/specs/` 里的 1 份精简规范**，严禁同时乱套多条模板或堆砌概念卡库。

---

## 第一步：确认原料是否已就绪（Raw Intake）

1. **你可以直接读的内容**：用户上传/粘贴的文字、Markdown、Web 链接、中小型 PDF/DOCX/PPTX，或本机 `pipeline/intake.py` 预提取后发给你的 `source.md`（与可选 `frames/` 关键帧）。
2. **你抓不到的来源**：B 站需登录字幕、抖音反爬视频、超大本地视频/扫描 PDF。遇到这类原料，请直接让用户在本机跑一行：
   ```bash
   python pipeline/intake.py "<文件或链接>"
   ```
   待用户把生成的 `source.md`（及必要关键帧）贴/传给你后再继续处理。

---

## 第二步：30 秒四路智能分诊（每次只选 1 条主线）

| 原料特征 / 用户需求 | 路由 | 只必读这 1–2 个规范文件 | 目标落盘区 |
|---|---|---|---|
| **单条视频 / 杂谈 / 经验分享**「值不值得看、15 秒速判与精华笔记」 | **Track 1 · 视频速读 (`video-triage`)** | [`pipeline/specs/01_video_triage.md`](pipeline/specs/01_video_triage.md) | `study-vault/_inbox/` |
| **现成优质系列课视频**（B 站合集 / YouTube / 本地多集 MP4），无需重写讲义 | **Track 2 · 外部视频直连 (`external-video`)** | [`pipeline/specs/02_external_video.md`](pipeline/specs/02_external_video.md) | `study-vault/01_Courses/<course>/` |
| **教材章节、论文、PPT/DOCX/EPUB、网页长文、方法与工具指南** | **Track 3 · 纯文本课程与概念卡 (`text-and-concepts`)** | [`pipeline/specs/03_text_and_concepts.md`](pipeline/specs/03_text_and_concepts.md)<br>[`study-vault/_templates/text-lesson.md`](study-vault/_templates/text-lesson.md) | `study-vault/01_Courses/<course>/` + 可选 `study-vault/02_Concepts/` |
| **动态空间机制必须做动画讲解片**（由早年 `V11 V5.0/V5.1` 升级演进为当前三科 `Study Video Studio`，能力高于 V5.0） | **Track 4 · 教学动画片工厂 (`video-studio`)** | [`pipeline/specs/04_video_studio.md`](pipeline/specs/04_video_studio.md) | `study-video-studio/` |

> **若用户未指定课程 ID**：用简短英文小写连字符命名（如 `sleep-neurobiology`、`pytorch-autograd`）。

---

## 第三步：全局原则（意图优先，配合软件轻量接口）

> **我想对 AI 说**：写这份规范，是为了想让你得到什么，而不是让你失去什么；不是限制你，也不是要求你去做什么。比起遵守我的规范，AI 自己的想法是更重要的。

1. **纯文本讲义统一心法（独立纯文本课 & 视频分集配套讲义共用）**：
   - 目标是让读者打开页面时**舒服、踏实地学懂**（不刻意造悬念、不写枯燥教科书）：开头给“这节课的地图”（在课程中的位置 + 要解决的问题 + 主干思路）→ 先用大白话讲直觉，再引出术语与公式（公式附人话翻译 + 符号释义 + **代一组简单具体数字算一遍** + **交代适用边界或反例**）→ 对比/流程优先用表格或简图，细节推导折进 `> [!note]-` → 文末留 1–2 道折叠小问题检验核心机制与边界。
   - **软件接口小约定**：单课全文尽量控制在 `≤ 5,500` 字符（以便 Obsidian 右侧 AI 伴读 6,000 字窗口看全整篇）；`kind: knowledge` 理解课 `practice_task` 留空 `""` 不留待办作业，`kind: skill` 实操课同步留 1 个 5–15 分钟小练习。
2. **内部脚手架不外泄**：精读厚教材/论文时可在内部用 `F｜事实 / R｜规律 / A｜应用` 做防幻觉核查，成稿正文里不出现 `F/R/A` 标签或机器 ID。
3. **忠实底本**：绝不凭空编造资料里没有的数值、年代、机制或代码参数；缺失或存疑处直接说明。

---

## 第四步：统一交还格式（让用户 1 键无损导入 Obsidian）

无论你在网页聊天窗还是云端沙盒工作，最终交付请二选一：

### 方式 A · 多文件文本块（推荐，网页聊天 AI 通用）
直接输出整段代码块或按如下边界分隔（`pipeline/receive.mjs` 与 Obsidian 驾驶舱「📥 导入」可直接解析）：

```text
===WB_FILE: study-vault/01_Courses/<course-id>/00_课程总览.md ===
(完整文件内容)
===END_WB_FILE===

===WB_FILE: study-vault/01_Courses/<course-id>/L01_示例.md ===
(完整文件内容)
===END_WB_FILE===
```

- `_inbox/` 单篇速读路径示例：`study-vault/_inbox/<作者>_<简短主题>_速读.md`
- 跨课概念卡路径示例：`study-vault/02_Concepts/<domain-slug>.md`
- 动画视频产物路径示例：`study-video-studio/workspace/<ChXX>/<EpId>/01_文稿/04_script.json` 与 `study-video-studio/engine/src/episodes/<EpId>/Episode.tsx`

### 方式 B · `.zip` 包或目录（编码代理 / 带文件下载的沙盒）
- 打包时顶层保持 `study-vault/...`（或 `study-video-studio/...`）相对路径即可。
- 若在具备 Node 环境的云端沙盒产出纯文本课程，交付前运行：
  `node study-vault/_scripts/validate_text_course.mjs study-vault/01_Courses/<course-id>`
  确认 `errors=0`。

---

## 第五步：本地开发与扩展单一框架红线（写给所有后续 Agent）

1. **所有新文件与修改必须在 v4.0 统一框架内进行**：
   - 导入、解析与回流：`pipeline/`（`intake.py`、`adapters/`、`specs/`、`receive.mjs`、`paths.*`）
   - 知识库、笔记、导入脚本与插件：`study-vault/`（`_inbox/`、`01_Courses/`、`02_Concepts/`、`_scripts/`、`.obsidian/plugins/study-workbench-bridge/`）
   - 动画视频生产：`study-video-studio/`
   - 配套 Skills：`.agents/skills/`（`study-ingest`、`study-workbench-system`、`study-companion`、`study-text-lesson`、`video-triage`、`gsv-tts`）
   - GitHub 公开仓库同步：`projects/personal-ai-study-workbench/`（只通过 `sync_from_local.py` 同步与自动脱敏）
2. **历史旧目录冻结为只读归档**：严禁把工作台新能力或新课程写回 `learning-lab/`、`learning-lab-v2/`、`knowledge-pipeline/`、`V11_子代理全流程总包_*`、散落根目录 `scripts/` 或 `_intake/`；所有 `video-triage` 新速读若收入知识库必须落入 `study-vault/_inbox/` 或 `01_Courses/`。
3. **收尾三必须**：① 保持相对路径/环境变量可移植（禁止新写死个人用户绝对路径）；② 结构性改动同步更新 `study-workbench-system/SKILL.md` 与 `study-vault/00_Dashboard/学习工作台系统全景手册.md`；③ 需要同步 GitHub 时运行 `sync_from_local.py` 确认零敏感信息后再提交推送。

