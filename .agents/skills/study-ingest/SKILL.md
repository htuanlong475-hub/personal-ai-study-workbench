---
name: study-ingest
description: >
  学习工作台全流程一体化引擎（「原始资料导入 → 4路智能分诊处理 → 校验合入 Obsidian 知识库 + GitHub 同步」）。
  支持 PDF(扫描检测/OCR)、PPTX、DOCX、EPUB、Markdown、网页 URL、B站/YouTube/抖音/本地 MP4；
  可协同本机 `pipeline/intake.py` + `pipeline/receive.mjs` 与云端 AI `AGENTS.md` 闭环。
  触发词：「导入资料」「处理这份材料」「收进知识库」「接收云端产出」「跑全流程」「study-ingest」「合并入库」。
---

# Study Ingest · 原始资料导入 → 智能处理 → 知识库闭环

> **人类/云端总览**：[`AGENTS.md`](../../../AGENTS.md)（仓库根目录单一指挥入口）。

## 一、三步极速闭环

### Step 1 · 原始资料统一抽取（遇到需要预处理的文件/链接时执行）
```powershell
python "d:\agent\pipeline\intake.py" "<文件路径 | 网页URL | B站/YouTube/抖音URL | 目录>"
```
- 自动输出干净的 `source.md`（+ 必要时的视频关键帧或扫描 PDF PNG 页面）到 `video-cache/intake/<slug>/`。
- 若需本地 OCR 扫描件 PDF：追加 `--ocr`；仅抓 B 站官方字幕不下载视频：追加 `--skip-download`。

### Step 2 · 按 `AGENTS.md` 四路分诊与加工
| 路由 | 唯一必读规范 | 落地目标 |
|---|---|---|
| 单视频 15 秒速读 | `pipeline/specs/01_video_triage.md` | `study-vault/_inbox/` |
| 外部视频合集直连建课 | `pipeline/specs/02_external_video.md` | `study-vault/01_Courses/<course>/` |
| 纯文本课程 + 可选概念卡 | `pipeline/specs/03_text_and_concepts.md` | `study-vault/01_Courses/<course>/` + `02_Concepts/` |
| 动态教学动画短片 | `pipeline/specs/04_video_studio.md` | `study-video-studio/` |

- 若你是交由云端 AI 处理：把根目录 `AGENTS.md` 所在 GitHub 地址 + Step 1 提取出的 `source.md` 一起发给云端 AI。

### Step 3 · 一键安全落盘与自动质检（本地 / 云端产包均适用）
```powershell
# 支持 .zip / 目录 / 粘贴包含 ===WB_FILE: ...=== 的文本文件
node "d:\agent\pipeline\receive.mjs" --input "<handoff.zip | dir | handoff.txt>"
```
- **安全无损合并**：已学课程绝不覆盖 `status`、`blindspots`、`last_studied` 与用户笔记区；写完自动跑 `validate_text_course.mjs` 并重建 `02_Concepts/00_概念索引.md`。
- **Obsidian 内操作**：在首页驾驶舱顶部直接点 **`📥 导入`** 弹窗即可粘贴云端 AI 文本包、选择 `.zip`、或 3 秒直连 B 站/YouTube 视频。
- **同步上 GitHub**：更新完成后运行 `python "d:\agent\projects\personal-ai-study-workbench\sync_from_local.py"` 检查并提交推送。
