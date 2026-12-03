---
name: video-triage
description: >
  Default skill for watching and triaging Douyin, Bilibili, or local videos.
  Cross-checks local Whisper transcript with video frames and outputs a clean,
  plain-language Markdown digest to d:\agent\video-notes\ so the user can tell
  in 15 seconds whether the video is worth watching and absorb all useful
  content without opening the original video. Use whenever the user pastes a
  Douyin/Bilibili/local video link or share card, or asks "帮我看这个视频",
  "看看这个视频", "总结这个视频", "值不值得看", "整理这个视频", "速读这个视频",
  "这个视频讲了什么", "看抖音", or "看视频".
---

# video-triage — 视频质量速判与人话速读文档

目标：**15 秒内帮用户判断这个视频值不值得看**；如果不需要看原片，用户只读这篇文档就能拿走 100% 的有效信息，不用二次翻译。

> **纯文本排版统一标准**：输出文档的正文排版、术语首现交代、公式人话译注与防剧透折叠块统一对齐 `d:\agent\.agents\skills\study-text-lesson\SKILL.md`（学习工作台 v3 纯文本阅读规范）。

---

## 1. 核心原则（必须遵守）

1. **说人话，零教材腔**：
   - 严禁把大白话硬包装成生造的抽象名词标签（例如不要写 `情绪投资观：`、`因地制宜拆解执行：`、`拒绝借口式归因：`）。
   - 严禁出现机器 ID、`F/R/A` 前缀、`[案例]` / `*(关联：...)*` 等格式噪音。
   - **新术语 / 英文缩写首现即译**：第一次出现陌生概念或英文缩写时，顺嘴用大白话"提一嘴"它是什么，或用括号注明全称（如 `中文全称（简称 XXX）`），绝不扔黑话不管。
   - 像一个头脑清醒的朋友口述重点：用自然结论式小标题，保留具体数字、人名、项目名和真实案例。
2. **先判质量，实话实说**：
   - 明确给出 4 选 1 结论：`强烈建议看原片` / `跳着看某几段` / `不用看原片，看文档就够了` / `可直接跳过`。
   - 遇到标题党、文不对题、私信引流软广、空壳演示、口径存疑或未验证规划，必须直接点破，不帮作者粉饰。
3. **结构好读，拒绝碎点墙**：
   - 对比选项、列参数/指标时优先用 **Markdown 表格**；讲操作流程用**编号步骤**或**极简 ASCII 流程图**，避免满屏平铺 `- ` 碎点。
   - 次要长内容（原文逐字摘录、代码片段、Prompt 模板、长参数表）折叠进 `> [!note]-`，保证首屏干脆利落。
4. **音画交叉校对，绝不盲信单模态**：
   - 用画面里的字幕、PPT、截图、代码和软件界面，纠正本地 Whisper 听错的专业术语、英文和数字。
   - 用语音转录补全画面字幕里可能因平台审核而隐去的品牌名或口播细节。

---

## 2. 本机采集与审阅流程

固定 Python 解释器：

```powershell
$py = "C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe"
$env:PATH = "D:\agent\tools;" + $env:PATH
```

### Step 1：获取本地音视频
- **抖音链接 / 分享口令**（`douyin.com` / `v.douyin.com`）：
  ```powershell
  & $py D:\agent\tools\douyin.py media "<URL-or-share-text>"
  ```
  - 输出缓存在 `D:\agent\video-cache\dy_<aweme_id>\`。
  - **本机已知问题容错**：若 `douyin.py` 已将 `video.mp4` 和 `audio.m4a` 下载至 100%，仅在最后 `ffmpeg mux` 阶段报错（如退出码 `-1073741502`），**无需重试下载**，直接进入 Step 2 分别处理 `video.mp4` 和 `audio.m4a` 即可。若生成了 `source.mp4`，则直接使用 `source.mp4`。
- **B 站链接 / BV 号**（`bilibili.com` / `b23.tv` / `BV...`）：
  - **推荐首选** `d:\agent\study-vault\_scripts\bili_fetch.py`（自动读取 `D:\agent\tools\bili-cookies.txt` 并用 PyAV 无损封装为 `.mp4`，彻底绕开本机 `ffmpeg.exe` 沙盒崩溃；同时支持多 P 信息查询与官方/AI 字幕拉取）：
    ```powershell
    & $py d:\agent\study-vault\_scripts\bili_fetch.py info "<URL-or-BV>"
    & $py d:\agent\study-vault\_scripts\bili_fetch.py media "<URL-or-BV>" --page 1 --out-dir "<cache-dir>"
    # 可选：先拉官方/AI 字幕；若返回 cues=0 再走 Step 2 本地转录
    & $py d:\agent\study-vault\_scripts\bili_fetch.py subs "<URL-or-BV>" --page 1 --out "<cache-dir>\bili_subs.srt"
    ```
  - **其他已有工具**：也可使用 `D:\agent\tools\vlab.py "<URL>" --detail balanced --model small --lang zh` 或 `D:\agent\tools\bili.py`；若遇到 `ffmpeg.exe` 报错，直接改用上述 `bili_fetch.py` 或把已下好的音视频流送入 Step 2。
- **本地视频文件**：直接使用该文件路径。

### Step 2：语音转录 + 画面审阅（并行执行）
- **语音转录**（对 `audio.m4a` 或 `source.mp4`；若 `bili_fetch.py subs` 已拿到完整官方字幕可直接复核，无字幕或字幕粗糙时必跑）：
  ```powershell
  & $py D:\agent\tools\transcribe.py "<audio-or-mp4-path>" --model small --lang zh --out "<cache-dir>\transcript.srt"
  ```
  *(专业术语极多或英文混杂时可改用 `--model medium`。)*
- **画面审阅**：
  - **短视频 / 小体积（≤ ~20 MB）**：直接用 `read_file` 读取 `video.mp4` 或 `source.mp4`，逐秒查看画面文字、图表、界面与截图。
  - **长视频 / 大体积（> ~20 MB）**：用 Python `av`（PyAV）均匀抽取 16–24 帧（宽度缩放到 640px；PPT/代码密集型缩放到 1024px）到 `<cache-dir>\frames\`，再并行用 `read_file` 查看关键帧：
    ```powershell
    & $py -c "import os, av; base='<cache-dir>'; fdir=base+'/frames'; os.makedirs(fdir, exist_ok=True); c=av.open(base+'/video.mp4'); dur=float(c.duration)/av.time_base; [ (c.seek(int(t*av.time_base), any_frame=False, backward=True), [ (lambda img: img.resize((640, int(img.height*640/img.width))).save(f'{fdir}/f_{t:04d}s.jpg', quality=80) if img.width>640 else img.save(f'{fdir}/f_{t:04d}s.jpg', quality=80))(f.to_image()) for f in [next(c.decode(video=0))] ]) for t in [int(i*dur/16) for i in range(16)] ]"
    ```

---

## 3. 输出文档模板与双路落盘约定

### 双路落盘约定
- **默认速读路（快速筛选）**：`d:\agent\video-notes\<作者>_<简短主题>_速读.md`
- **学习仓库路（系统吸收）**：若视频值得系统学习，或用户明确要求「收进学习仓库」，直接保存或同步复制到 `d:\agent\study-vault\_inbox\<作者>_<简短主题>_速读.md`（若已归属具体课程，放入 `d:\agent\study-vault\01_Courses\<course>\`）。
- 文档自带 Obsidian Study Workbench v3 兼容 Frontmatter（`cssclasses: [study-reading]`、`modality: text`）与批注锚点，落入 `study-vault` 后即可自动以 `740px` 居中精读书页排版显示，并原生支持划选正文「💬 问 AI / 💡 举反例 / 📝 记批注」。

### 输出文档模板

````markdown
---
type: video-digest
modality: text
cssclasses: [study-reading]
author: <作者名>
duration: "<MM:SS>"
source_url: "<原片 URL 或本地文件路径>"
verdict: <强烈建议看原片 | 跳着看某几段 | 不用看原片，看文档就够了 | 可直接跳过>
rating: <★☆☆☆☆ 到 ★★★★★>
created: YYYY-MM-DD
tags: [study/video-digest]
---

# <视频标题>

> [!abstract] 15 秒速判与导读
> - **值不值得看**：**<强烈建议看原片 / 跳着看某几段 / 不用看原片，看文档就够了 / 可直接跳过>**
> - **质量评价**：<★☆☆☆☆–★★★★★>（<一句话直说干货密度、是否文不对题/引流/硬核>）
> - **一句话看完**：<1–2 句大白话讲清这个视频到底干了什么、核心结论是什么>
> - **适合谁 / 不适合谁**：适合 <能直接获益的人群>；不适合 <不必浪费时间的人群>

**作者**：<作者名> ｜ **时长**：<MM:SS> ｜ **原片**：[<平台>链接](<URL>)

---

## §1 <自然大白话结论式小标题> [MM:SS–MM:SS]

<先用 1–2 句大白话讲清本段核心结论与来龙去脉；首次出现新术语或英文缩写时顺嘴解释，或写作 `中文全称（简称 XXX）`。>

<!-- 对比方案、列参数/优缺点时优先用表格；避免平铺碎点 -->
| 对比项 / 维度 | 原片做法或数据 | 关键结论 / 适用条件 |
|---|---|---|
| ... | ... | ... |

> [!warning] 避坑提醒 / 原片水分
> <直接点破未说透的前提、样本红利、口径存疑、私信引流软广或实操坑点；本段无坑则省略此块>

## §2 <自然大白话结论式小标题> [MM:SS–MM:SS]

<讲操作步骤用编号列表，讲流程/机制用极简 ASCII 流程图；只在真正关键的数字、转折词或工具名上少量加粗。>

1. **第一步**：<具体做法与画面实证>
2. **第二步**：<具体做法与关键数字>

```text
输入 / 触发 ──▶ 核心动作 ──▶ 产出 / 验证结果
```

> [!note]- 展开细节 / 原文参考
> <折叠次要长内容：原片逐字摘录、代码片段、Prompt 模板、长参数表等，保持首屏清爽；无此类内容则省略>

---

## 值得回看的片段
<!-- 若判断「不用看原片」或「可直接跳过」，改为「## 为什么不用看原片」 -->

- [MM:SS] <说明该片段值得亲眼看的原因（如界面实操、对比图、演示效果；保持不加反引号以便在 Obsidian 中自动识别为可点击时间戳）>
- <若改为「为什么不用看原片」：直白交代水分、缺失证据、替代看文档的理由>

---

## 📝 阅读批注（划选正文可一键摘录）

- 
````

**排版微调提示**：
- 正文按主题自然拆分为 `## §1`–`## §5`，每节标题直接给大白话结论并附 `[MM:SS–MM:SS]`。
- `[!warning]`、`[!note]-`、表格与 ASCII 流程图均按需选用，**不要为了凑结构硬塞空块**。
- 末尾保留 `## 📝 阅读批注（划选正文可一键摘录）`，与 Obsidian 插件 `saveSelectionExcerpt` 精确匹配。

---

## 4. 对话回复规范

写完文档后，在聊天回复中保持精简：
1. 给出生成文档的可点击 `file:///` 链接（若同步落入 `study-vault`，一并附上链接）。
2. 用 **2–3 行**直接给出「值不值得看 + 质量打分 + 一句话结论」，让用户不用点开文档也能先完成筛选。
3. 若视频干货扎实（`★★★★☆` 以上或适合系统吸收）且默认仅保存在 `video-notes\`，末尾可顺带一句提示「如需收进学习仓库，说一声即可同步到 `study-vault\_inbox\`」。
