# HyperFrames Launches (`heygen-com/hyperframes-launches`) 深度调研与 Study Video Studio 视觉升级方案

> **调研对象**：[heygen-com/hyperframes-launches](https://github.com/heygen-com/hyperframes-launches)
> **目标工作区**：`d:\agent\study-video-studio\`（Remotion 4 + React 18 + KaTeX + GPT-SoVITS，含 `bio` / `math` / `psych` 三套视觉包）
> **约束核验**：本文所有文件路径、代码片段、缓动公式、令牌与项目清单均来自实测拉取的仓库源码与本地源码只读检查，未对 `engine/src/` 做任何修改。

---

## 1. Repo Fact Sheet（仓库事实档案）

| 维度 | 实测事实 |
|---|---|
| **仓库地址** | `https://github.com/heygen-com/hyperframes-launches`（默认分支 `main`；GitHub API 实测 724 Stars / 80 Forks） |
| **仓库定位** | HeyGen 官方产品发布片及 HyperFrames 框架宣传片的开源组合源码（"Open-source HyperFrames compositions behind HeyGen's product launch videos"） |
| **开源协议** | **Apache License 2.0**（见根目录 `LICENSE`、`NOTICE`、`README.md`）。仅适用于 HeyGen 原创的编排源码、配置与文档；**明确排除**仓库内打包的音视频素材、品牌 Logo/截图、商业字体（如 `TT Norms Pro`、`ABC Solar Display`、`Galaxie Copernicus`）及第三方软件。 |
| **核心技术栈** | - **HyperFrames Runtime + CLI**（各子项目 `package.json` 固定版本如 `hyperframes@0.6.75` ～ `0.7.94`，要求 Node.js `>= 22` + FFmpeg + 无头 Chrome 逐帧截图）<br>- **HTML-First Declarative Timing**：根 `index.html` 与 `compositions/*.html`（`<template>`）通过 `data-composition-id`、`data-composition-src`、`data-start`、`data-duration`、`data-track-index` 与 `class="clip"` 声明片段时序<br>- **GSAP `3.14.2`**：所有动画构建为 **paused** timeline 并挂载到 `window.__timelines[id]`，由 HyperFrames 运行时按帧 `seek` 驱动<br>- **CSS / SVG / Canvas 2D / WebGL2 / Three.js / Lottie**：`container-type: size` + `cqw` 响应式单位（1920×1080 下 `1cqw = 19.2px`）、SVG `<filter>` / `clip-path` / CSS `mask`、Canvas 2D（ASCII 闪电、半色调栅格）、WebGL2 GLSL Shader（液体折射、Domain-Warp 溶解）、Three.js + `.glb` 3D 模型、`.lottie` |
| **资源管理** | Git LFS 托管 `.mp4` / `.mp3` / `.wav` / `.png` / `.jpg` / `.woff2` / `.otf`；HTML / CSS / JS / JSON / Markdown 以纯文本存储 |

### 已验证子项目全量清单（共 20 个顶层目录）

| 目录名 | 类型 / 画布 | 核心内容与已验证的参考文件 / Helper |
|---|---|---|
| `HF-heygen-stripe/` | HeyGen × Stripe 39s 发布片 | `index.html`、`HANDOFF-V7.md`、`STUDY-V12-vs-TAKE6.md`、`compositions/{open-aroll,lockup,commands,terminal,rotary,aroll-rise,captions,payoff,endcard}.html` |
| `heygen-apple-motion/` | 4 套可换肤 Apple 风动效模板 + 2 个品牌案例 + 串烧 | `README.md`、`01-ui-sting/`（720×720, 10.8s, 含 `AGENTS.md` / `ledger.json`）、`02-bouncy-ui/`（1080×1080, 3D 弹性 UI）、`03-message-sting/`（720×720）、`04-generate-reel/`（720×1280 竖屏）、`examples/{instagram,spotify}/`、`hero/` |
| `hyperframes-launch/` | HyperFrames 官方 49.77s 发布片（1920×1080 @ 30fps） | `index.html`、`HANDOFF.md`、`STORYBOARD.md`、`SCRIPT.md`、16 个 `compositions/`（`glass-intro.html`、`flex-css.html`、`flex-gsap.html`、`flex-shader.html`、`flex-threejs.html`、`thesis.html`、`engine.html`、`cta.html`、`canvas-close.html` 等） |
| `cloud-render-launch/` | Cloud Render ~41s 发布片 | `index.html`、`HANDOFF.md`、`design-system/frame.md`（完整品牌设计令牌规范）、10 个 `compositions/`（`opener.html`, `textbeat.html`, `worker.html`, `fleet.html`, `payoff.html` 等） |
| `claude-design-send-hyperframes-launch/` | 1080×1080 剪贴纸质风格发布片 | `BRIEF.md`、`HANDOFF.md`、`STORYBOARD.md`、`compositions/{s1-open,s1-square,s2-ui,s3-flyover,s4-thesis,s5-outro}.html` |
| `claude-paper-launch/` | Anthropic Claude 纸张风格宣传片 | `FRAME-claude.md`、`index.html`、11 个 `compositions/`（`connector-morph.html`, `thinking-big.html` 等） |
| `figma-launch/` | Figma 集成发布片（11 幕） | `HANDOFF.md`、`STORYBOARD.md`、`index.html`、`compositions/act1.html` ～ `act11.html` |
| `frame-md-launch-storyboard/` | Frame.md 叙事分镜发布片 | `DESIGN (1).md`（完整设计系统文档）、`HANDOFF.md`、`compositions/scene-01-hook.html` ～ `scene-08-close.html` |
| `inspector-launch/` | Inspector 半色调栅格发布片 | `DESIGN.md`、`HANDOFF.md`、`HANDOFF-LOGO-INTRO-PORT.md`、`background-studies/{halftone-background-study,halftone-motion-examples}.html` |
| `texture-launch-video/` | 纹理与材质溶解实验片 | `DESIGN.md`、`compositions/domain-warp-dissolve.html`、`assets/texture-mask-text/masks/`（64 张 PBR 纹理遮罩图） |
| `liquid-brand-refraction/` | WebGL2 液体折射 & 3D 棱镜品牌片 | `js/liquid-refraction.js`（WebGL2 折射+色散 GLSL）、`js/liquid-pop-v2.js`、`shot-plan.json`、`assets/heygen-prism.glb` |
| `timeline-launch/` | 时间轴编辑器发布片 | `HANDOFF.md`、`STORYBOARD.md`、`compositions/{act0-intro-bell,act2b-spiral,act3-not-anymore,act5-save-time,act6-logo}.html` |
| `pr-to-video-launch/` | GitHub PR 转视频发布片 | `index.html`、`compositions/{opener,pr-scroll,feature-code,feature-discussion,feature-flow,cta}.html` |
| `sfx-music-launch/` | 音效与配乐发布片 | `STORYBOARD.md`、`index.html`、`compositions/{until-now,terminal-music,terminal-sfx,button-spam,outro}.html` |
| `website-to-hyperframes/` | 网址抓取自动成片 Demo | `README.md`、`SCRIPT.md`、`STORYBOARD.md`、`compositions/act-1-cold-open.html`、`act-3-clips/*.mp4` |
| `codex-five-hour-limit-replica/` | 5 小时限额 UI 复刻短片 | `HANDOFF.md`、`STORYBOARD.md`、`tools/gen.py`（Python 帧数据生成辅助）、`compositions/{chat,headline,lockup}.html` |
| `spacex-launch/` | SpaceX / Grok 主题发布片 | `FRAME-grok.md`、`design.md`、`beats/launch-music-trimmed.mp3.json`、`compositions/*.html` |
| `k3-promo/` | Kimi K3 宣传片 | `index.html`（单文件 97KB 复杂编排）、`k3-promo.mp4` |
| `variables-launch/` | 变量化 Hook 变体片 | `HANDOFF-HOOK-VARIANTS.md`、`boards/storyboard.html`、`compositions/scene-01.html` ～ `scene-09.html` |
| `vfx-heygen-combined/` | iPhone `.glb` + 网页截图合成测试 | `DESIGN.md`、`COMBINED_VIDEO_HANDOFF.md`、`compositions/vfx-text-cursor.html`、`scripts/capture-heygen-mobile.ts` |

---

## 2. Standout Anti-AI-Slop Choreography & Visual Gems（反“AI 味”编舞与视觉瑰宝）

`study-video-studio` 当前痛点（尤其在 `Psych-Demo-E01`、`Layouts.tsx` 的 `CompareDual` 和 `FormulaBlock` 中明显可见）在于：**每镜套圆角卡片盒 + 上色条 + `boxShadow` + `easeOutCubic` 独立淡入淡出 + 镜间硬切停顿**。`hyperframes-launches` 之所以呈现出“大厂片头/Apple Keynote 级”的昂贵质感，核心靠以下 5 类可复现工程技法：

### 2.1 单一缓动家族 + 切点矢量匹配（One Ease Family & Matched-Vector "Cut-the-Curve"）
- **核心法则**（见 `heygen-apple-motion/README.md`、`01-ui-sting/index.html`）：
  1. **全片只用一对镜像指数曲线**，严禁混用“果冻弹跳（stock elastic）”或匀速线性移动：
     ```js
     // heygen-apple-motion/01-ui-sting/index.html L290-291
     const EO = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));   // arriving（约 0.13s 时间常数刹停）
     const EI = (p) => (p <= 0 ? 0 : Math.pow(2, 10 * (p - 1)));  // leaving（加速甩出）
     ```
     > 源码注释特别警告：**不要用 GSAP 内置 `"expo.out"` 替代 `EO`**，内置多项式不同，会导致出画偏移 5–14px。
  2. **切点不停顿（Matched Vectors at Every Cut）**：上一镜元素绝不在切点前刹停，而是在 `EI` 加速出画并叠加大模糊（`filter: blur(7px–30px)`）的**半途硬切**；下一镜元素以**同轴、同向、相近初速度**带残影模糊（`blur(6px–22px) -> 0px`）用 `EO` 刹入（见 `act3-not-anymore.html` L275-287：`y: 280, filter: "blur(10px)" -> y: 0, blur(0px)`；`s4-thesis.html` L18-20：精确求解首帧位移 `X = 139` 使第 0 帧速度达到 `1054 px/s`，匹配前镜出画速度 `1058 px/s` 的 99.6%）。
  3. **静止背景与运动前景分层（No Edge Gap）**（`thesis.html` L9-15、`engine.html` L9-11）：背景层（`.thesis-bg` / `.eng-bg`）放在 `.thesis-wrap` / `.eng-wrap` **外部**，转场只推拉/模糊前景容器，彻底避免整画布平移露出黑边。

### 2.2 连续世界画布推镜 + 穿窗转场（Continuous World Canvas & Zoom-Through Portal）
- **纵深长画布运镜替代 PPT 翻页**（`hyperframes-launch/compositions/engine.html`）：
  整个 10.68 秒片段没有一张“卡片页面”，而是构建了一张 `1920 × 6000` 的连续竖向画布（`.eng-canvas`），Step 1/2/3 与结尾分别锚定在 `y=360, 1820, 3280, 4400`，中间用虚线 SVG 连线（`stroke-dashoffset`）与光点（`.flow-pip`）串联，镜头通过单段连续平移 `y: 0 -> -1460 -> -4310`（`power2.inOut`）丝滑推进，甚至让 Step 3 在镜头扫过途中动态现身（"slides through, camera doesn't park"）。
- **穿窗转场（Zoom-Through Portal）**（`s4-thesis.html` L430-440、`cloud-render-launch/design-system/frame.md` L154-157）：
  编辑器里的小视窗 `.slot392`（392×392）设置 `transform-origin: 0 0`，通过 `scale: 2.75510, x: -292.5, y: -261` 直接放大吞噬全屏（1080/392），同时四周工具栏/聊天框分错峰（`4.44s / 4.47s / 4.50s / 4.53s`）淡出——**把“UI 局部特写”直接变成下一幕舞台，无需切镜**。

### 2.3 编辑部级动态排版与“微瑕反机械感”节律（Editorial Kinetic Type & Organic Imperfection）
- **衬线/等宽强对比与反弹性字间距**：
  - `thesis.html` 与 `engine.html` 在暖奶油底（`#fbf4e3` / `#F4F1DE`）上使用 `132px` `Instrument Serif` 正体 + 斜体混排，搭配 `28px` `JetBrains Mono` 眉标，无任何外框与卡片阴影。
  - `thesis.html` L215-218 指出：微呼吸动效**严禁动画 `letter-spacing`**（会触发字形整数像素重排抖动），改用 `scaleX: 1.0123` 模拟微弱字距张力。
- **高光扫字与局部冲击**（`thesis.html` L111-121, L196-212）：
  先用逐词速度匹配滑入（`line1Slides = [360, 120, 60, 25, 12]`）并**提前将金句尾词 `"video."` 拉到口播前 0.8s 落地做视觉预判**；落地后触发全句 `scale(1.012)` 脉冲，同时通过 `background-size: 300% 100%` + `background-clip: text` 将彩虹/品牌色流从 `100% 0` 扫向 `0% 0`。
- **确定性字符乱码重组（Deterministic Scramble）**（`s4-thesis.html` L312-373）：
  用纯函数正弦哈希 `hash(step * 31 + w * 17 + i * 7)` 与**测宽裁剪后的等窄字符池** `POOL`（剔除 `W / M / @ / %` 等超宽字形防换行跳动）逐字解密；并且**背景暗化与字体切换在乱码中途（1.94s）同步点火**，让文字直接“解密进新世界”，消除两段式割裂感。
- **反机械节律（Organic Stagger & Asymmetric Pitch）**：
  - `01-ui-sting/index.html` L322-335：导航行纵坐标刻意设为不均等间距 `cy: [188, 264, 344.5, 433, 521]`，注释直言 *"an even pitch reads mechanical at this scale"*；打字帧索引表 `TYPE` 刻意插入双帧停顿 `[1,2,3,4,4,5...]`；
  - `s4-thesis.html` L402-408：阶梯触发间隔手动递减（`0.13s -> 0.11s`，倍率 `×0.846`），做加速级联而非节拍器等距错峰。

### 2.4 像素级局部合成绝技（Selective Motion Blur, Clipped Shimmer & Mask Wipe）
- **仅对末位数字施加纵向动态模糊**（`01-ui-sting/index.html` L186-190, L228, L404-405）：
  高速滚动的数字计数器把高位 `#d-head` 与个位 `#d-tail` 拆开，仅对 `#d-tail` 挂载 SVG 滤镜 `<feGaussianBlur stdDeviation="0 2.1" />`，高位保持锐利可读，个位呈现真实机械里程表高速拖影。
- **字形裁切流光（Glyph-Clipped Shimmer）**（`01-ui-sting/index.html` L169-182）：
  用 `mask: url("assets/hf-lockup.svg") center / contain no-repeat` 把斜切高光条 `#g-shine`（`skewX(-18deg)`）精准限制在 Logo/字形内部，绝不污染纯色背景。
- **双向耦合阻尼对撞（Damped Counter-Bounce）**（`01-ui-sting/index.html` L357-363, L503-514）：
  符号与文字分别取相反符号的衰减正弦 `A = 30.3 * Math.exp(-t / 0.279) * Math.sin((2 * Math.PI * t) / 0.5)`，并给词与词加 1–2 帧微错峰（`"Made"`、`t - 2/FPS` 的 `"with"`、`t - 1/FPS` 的 lockup），避免整体僵硬平移。
- **反差剪贴卡与发丝线层级（Anti-Card-Box Doctrine）**：
  `cloud-render-launch/design-system/frame.md` L123-124 与 `texture-launch-video/DESIGN.md` L156-158 明确要求：**用明度阶梯（`#F0EFE9` → `#F6F5F1` / `#0A0A0A` → `#111113`）+ `1px` 实线/虚线边框取代厚重 `box-shadow` 与圆角卡片壳**。
- **背景提前 0.1s 预告转场**（`inspector-launch/DESIGN.md` L26-27）：全局连续底纹（半色调栅格/网格）在前景镜头切换前 `0.1s` 先行发生一次节奏位移或明暗呼吸，让观众潜意识预知剪切。

---

## 3. Integration Assessment for `study-video-studio`（集成适配评估）

### 3.1 总体架构兼容性定性：**Bridgeable（时序与缓动模型高度同构）/ Pattern-Only（不可直接跑 HyperFrames 运行时）**
- **为什么不能直接引入 HyperFrames HTML/GSAP 运行时**：
  `study-video-studio` 基于 **Remotion 4 + React 18**，核心铁律（`engine/src/lib/anim.ts` & `validate_episode.py`）是**纯函数、零副作用、任意帧并发无状态渲染**；而 HyperFrames 使用 `window.__timelines` + GSAP 命令式 DOM 补间与多 iframe 组合加载，直接混用会与 Remotion 虚拟 DOM 冲突，且多 worker 并发抽帧时 `onUpdate` 回调极易丢帧。
- **为什么理念与算法“零阻力”可移植**：
  `engine/src/stage/elasticTimeline.ts` 已经具备 `u ∈ [0,1]`、`holdProgress`、`cueWindow()`、`sub()` 与 `carryOver` 接口（`ElasticShotSpec` 第 22 行已预留 `carryOver?: boolean` 和 `cam?: string`！），`engine/src/motion/curves.ts` 也已实现 `easeSnapOut`、`easeWhip`、`cascade()`。我们只需将 HyperFrames 的 `EO`/`EI`、Matched-Vector 跨镜衔接、无框排版与局部 SVG 滤镜**转译为纯函数 React/SVG/CSS 组件**即可原生接入 Remotion 与云端 `.zip` 管线。

### 3.2 与 `study-video-studio` 现有模块映射表

| `study-video-studio` 模块 | 现状痛点（已查实源码） | HyperFrames 对应迁移方案 |
|---|---|---|
| **`math` 包**<br>`DarkBoardStage.tsx`, `FormulaBlock.tsx`, `CoordinatePlane.tsx`, `theme.ts` | `FormulaBlock` 固定包裹 `rgba(18,26,42,0.84)` 圆角大框+重阴影（`0 14px 36px`）；公式入场仅用缓慢的 `easeOutCubic` + `translateY(12px)` | 借鉴 `engine.html` / `frame.md` 明度阶梯与 `thesis.html` 无框字排：为 `FormulaBlock` 增加 `frameless` 黑板直出模式（去掉外框与投影，仅保留发光左细线与项级扫描高亮）；用 `EO` 替代 `easeOutCubic` 提升公式与坐标曲线起势锐度 |
| **`psych` 包**<br>`EditorialStage.tsx`, `EditorialCard.tsx`, `BrainSchematic.tsx`, `theme.ts` | `Psych-Demo-E01` 依赖大量 `EditorialCard` 白底圆角框（`borderRadius: 14`, `borderTop: 4px`）堆叠项目符号（bullets），读感接近“AI 信息卡片 PPT” | 借鉴 `claude-design` / `thesis.html` / `frame.md` 学术编辑部语言：**去圆角重框**，改用 `1px` 顶/侧发丝线分栏 + 超大号 `metric` 数字（带 `vsmear` 末位动态模糊）+ `Instrument Serif`/`Noto Serif SC` 衬线大字观点句直接落于 `#FAF9F6` 纸面 |
| **`bio` 包**<br>`BauhausStage.tsx`, `CamZoomStage.tsx`, `assets/scientific/*` | `Bio-Demo-E01` 已引入 `easeSnapOut`/`easeWhip`/`FocusLens`，但镜间仍为硬切替换，且局部缩放停留在 SVG `<g>` 内部 | 借鉴 `s4-thesis.html` **Zoom-Through 穿窗放大** 与 `engine.html` **6000px 连续世界画布**：将 `CamZoomStage` 升级为跨镜连续坐标世界，使 `CellPanorama -> ErContinuum -> RibosomeCutaway` 像一镜到底显微推进 |
| **共享版式**<br>`engine/src/layouts/Layouts.tsx` | `CompareDual` 硬编码了 `borderRadius: 14` + `borderTop: 4px` + 重投影卡片壳；`StageHeader` 仅支持单一固定字号结构 | 为 `CompareDual` / `OverviewZoom` 增加 `surface="editorial" \| "hairline" \| "card"`；将 `HeroStage` 扩展为支持“大字观点+极简底纹”的去框全屏版式，严守 `SafeFrame` 底部 `152px` 字幕安全区 |
| **动效库**<br>`engine/src/motion/` (`curves.ts`, `camera/`, `reveal/`, `choreography/`) | `curves.ts` 有 `easeSnapOut`（5.6 次幂）和 `easeWhip`，但缺少 HyperFrames 的 `EO`/`EI` 镜像族；缺少跨镜衔接包装器与动态文字揭幕原语 | 新增 `easeExpoOutHF`/`easeExpoInHF`、阻尼对撞函数；新增 `CameraCut`（切点矢量匹配）、`KineticHeadline`（词级速度匹配滑入+流光扫字+裁切揭幕）、`OdometerNumber`（末位纵模糊计数器） |
| **云端 AI 文档与门禁**<br>`packs/*/docs/05_创意美学与动画师指南.md`, `组件与版式速查.md`, `build_cloud_bundle.py`, `validate_episode.py` | 指南中虽写了“拒绝廉价 PPT”，但 `Psych-Demo-E01` 与速查鼓励使用 `EditorialCard` / `CompareDual` 卡片，云端 AI 自然产出“卡片盒”页面 | 更新 Gold Demo 与 1 页美学指南/速查表：明确禁用“多圆角卡片+长 bullets 堆砌”，提供声明式参数（如 `surface="hairline"`、`frameless`、`<CameraCut>`），无需云端 AI 手算像素速度即可一次过 `validate_episode.py` |

### 3.3 四维量化评估（1–5 分）

| 评估维度 | 评分 | 实证依据与说明 |
|---|---|---|
| **Visual Impact（视觉提升度）** | **5 / 5** | 切点矢量匹配 + 去卡片化编辑部大字排版 + 穿窗/长画布运镜 + `vsmear` / 字形流光直接根治“AI 卡片盒 + 僵硬翻页”两大核心痛点。 |
| **Integration Effort（改造成本）** | **2 / 5**（纯 TS/React 技法移植）<br>**4 / 5**（若强行桥接 GSAP/WebGL2） | **（注：1=极低成本，5=极高成本）**。移植 `EO`/`EI`、去框版式、SVG 滤镜、纯函数 `CameraCut` 与 `KineticHeadline` 仅需改动少量核心 TSX/TS 文件；但若试图把 HyperFrames 的 GSAP 运行时或 WebGL2 Shader 原封塞入 Remotion，改造成本与维护风险极高。 |
| **Remotion Fit（Remotion 契合度）** | **4 / 5**（转译为 `u` 驱动纯函数）<br>**1 / 5**（直接运行 HTML/GSAP） | 转译后 100% 契合 Remotion 帧确定性与 `useElasticTimeline`；唯一需注意是扩展 `holdBeats` 期间的出口动效时间窗（见下文 Pitfall 4）。 |
| **Cloud-AI Friendliness（云端 .zip 友好度）** | **5 / 5** | 将复杂动效封装进 `Layouts.tsx` 变体 props、`FormulaBlock` 的 `frameless` 属性与声明式 `<CameraCut>`/`<KineticHeadline>` 后，云端 AI 无需写 GSAP 或手算导数，零增加 `validate_episode.py` 门禁报错风险。 |

### 3.4 诚实避坑清单（Honest Pitfalls）

1. **GSAP / `onUpdate` / CSS `@keyframes` 破坏 Remotion 多进程确定性**：
   Remotion 渲染时并发开启多个无头标签页随机跳帧（seek）。禁止引入 GSAP `window.__timelines` 或 `onUpdate` 回调（HyperFrames 自己在 `HF-heygen-stripe/HANDOFF-V7.md` §5.8 也承认 *"onUpdate is frozen on snapshots/seek"*）。一切动画必须保持为 `u / enterU / exitU` 的纯函数映射。
2. **底部 `132px` 字幕安全带碰撞风险**：
   HyperFrames 大多数发布片无常驻底部字幕条，因此元素可以直接向屏幕下方 `y: +760` 甩出（如 `s4-thesis.html` L378）。`study-video-studio` 的 `DarkBoardStage`、`EditorialStage`、`BauhausStage` 均在底部保留 `132px`（或 `12.5%`）字幕带。所有 `CameraCut` 位移与 `blur` 出场**必须包裹在位于字幕带上方的 `overflow: hidden` / `clipPath` 舞台容器内**（`height: 948px`），否则出画文字会瞬间压住字幕。
3. **`useElasticTimeline` 的 `u` 在 `holdBeats` 期间锁死为 `1.0` 的陷阱**：
   核对 `engine/src/stage/elasticTimeline.ts` L64-67：`u` 在进入 `holdBeats` 后恒定为 `1.0`，而 `holdProgress` 在镜尾 `0 -> 1` 推进。如果把 HyperFrames 的“出画加速 `EI`”绑定在 `u` 上，镜头会在 `holdBeats` 期间静止，违背“切点仍在运动”原则！**出画矢量动画必须绑定 `holdProgress`（或专门的 `exitU`）**。
4. **商业字体与系统字体静默替换（Font Aliasing）**：
   `hyperframes-launches` 大量依赖 `TT Norms Pro`、`ABC Solar Display`、`Galaxie Copernicus`（`01-ui-sting/README.md` 明确提示无再分发权，且 Chromium 渲染器会静默别名替换系统字体导致字宽测量失准）。我们在中文教学视频中必须继续绑定本机可控字体栈（`Noto Sans SC`、`Noto Serif SC` / `Songti SC`、`JetBrains Mono`、`KaTeX_Main`），且不依赖运行时 DOM 宽度测算。
5. **跨镜头透明叠化发灰（Crossfade-Dip）与 `blur` 压平 3D**：
   `HF-heygen-stripe/HANDOFF-V7.md` §5.3 和 §5.5 实测指出：同底色两镜直接做 0→1/1→0 `opacity` crossfade 会在中点导致整体明度下沉发灰（"crossfade-dip"），正确做法是**保持底色/背景不动，仅对前景内容做矢量错位切换**；另外 CSS `filter: blur()` 会强制压平祖先元素的 `transform-style: preserve-3d`，3D 翻转容器外层不可套模糊滤镜。

---

## 4. 3 Concrete Adoption Proposals（三阶段落地改造方案）

### 方案一：Quick Win（1–2 小时）—— 全面“去卡片盒化”与引入 `EO`/`EI` 锐利曲线
**目标**：不改时间轴架构，立刻消除 `math`/`psych` 的“圆角白框 PPT 感”和“肉感慢缓动”。
- **精确修改路径**：
  1. `d:\agent\study-video-studio\engine\src\motion\curves.ts`
     - 新增 HyperFrames 原版精确曲线：`easeExpoOutHF(t)`（`1 - Math.pow(2, -10 * t)`）、`easeExpoInHF(t)`（`Math.pow(2, 10 * (t - 1))`）、`dampedBounce(t, amp, tau, period)`（复刻 `01-ui-sting` 的 `exp(-t/0.279) * sin(2πt/0.5)`）以及 `shimmerSweep(t)`；并将其加入 `MotionEasing` 类型映射，供 `cascade()` 与所有组件直接调用。
  2. `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx`
     - 为 `CompareDual`、`OverviewZoom` 增加 `surface?: 'hairline' | 'editorial' | 'card'`（建议默认设为 `'hairline'`）：去掉 `borderRadius: 14`、`border` 四周框与厚重 `boxShadow`，改用 `borderTop: 2px solid color` + 极浅单层明度差背景（`pal.surfaceAlt` 或透明底）+ `1px` 中央竖向发丝分割线；
     - 升级 `StageHeader`：增加 `titleVariant?: 'sans' | 'editorial'`，在 `psych` / `bio` 模式下允许标题使用衬线大字（`42px`）+ 等宽小眉标强对比。
  3. `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx`
     - 新增 `frameless?: boolean` 属性（默认 `true` 或在 `SplitFormulaVisual` 中启用）：移除外层圆角容器 `backgroundColor`、`border` 与 `0 14px 36px` 投影，让 KaTeX 公式直接悬浮在 `DarkBoardStage` 径向暗黑板背景上，仅保留活动行的 `3px` 发光左竖线与 `rgba(56,189,248,0.08)` 极淡底晕。
  4. `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx`
     - 新增 `variant?: 'ruled' | 'card'`：`'ruled'` 模式下移除圆角矩形白框与投影，改为“顶部 2.5px 语义横线 + 左对齐大号衬线标题 + 右上角超大等宽数据指标 + 无圆点/细竖线条目排版”。

### 方案二：Medium Upgrade（1–2 天）—— 切点矢量匹配镜头器、编辑部动态标题与 `vsmear` 滤镜
**目标**：打通镜间呼吸与运动连续性，让字幕区以上的视觉主舞台具备“电影级剪辑流”。
- **精确修改路径**：
  1. `d:\agent\study-video-studio\engine\src\stage\elasticTimeline.ts`
     - 在 `ElasticTimelineState` 中新增 `enterU`（镜首 `0..0.35s` 归一化入场进度）与 `exitU`（利用每镜末尾 `holdProgress` 后半段或末 `0.28s` 的归一化出场进度），不改变现有 `beats`/`holdBeats` 计算逻辑，完全向后兼容既有剧集。
  2. `d:\agent\study-video-studio\engine\src\motion\camera\CameraCut.tsx` *(新建)* 及 `d:\agent\study-video-studio\engine\src\motion\index.ts` *(导出)*
     - 实现纯函数 Remotion 容器 `<CameraCut direction="left" | "up" | "zoom" enterU={...} exitU={...} maxBlur={8}>`：
       - 入场用 `easeExpoOutHF(enterU)` 从偏移位置 + `blur(maxBlur -> 0)` 刹停；
       - 出场用 `easeExpoInHF(exitU)` 向**同方向**加速甩出 + `blur(0 -> maxBlur)`，实现“上镜甩出、下镜承接”的 Cut-the-Curve 无缝动势；
       - 严格包裹在 `SafeFrame` 安全高度内，绝不越界污染底部 `132px` 字幕带。
  3. `d:\agent\study-video-studio\engine\src\motion\reveal\KineticHeadline.tsx` *(新建)*
     - 移植 `thesis.html` 与 `act3-not-anymore.html` 招牌字效：支持逐词/逐字块 `clipPath: inset(100% 0 0 0)` 向上切入、词级递减级联错峰（如 `0.13 -> 0.11` 加速节奏）、重点词 `background-clip: text` 流光扫色与落地 `scale(1.012)` 脉冲；内置 `scaleX` 微呼吸避免抖动。
  4. `d:\agent\study-video-studio\engine\src\packs\math\DarkBoardStage.tsx` 与 `d:\agent\study-video-studio\engine\src\packs\psych\EditorialStage.tsx`
     - 在舞台根 `<svg><defs>` 预埋 `<filter id="hf-vsmear"><feGaussianBlur stdDeviation="0 2.1" /></filter>`，供数值计数/参数扫描组件在高速跳变末位数字时一键挂载；
     - 在背景网格/页框层增加基于 `exitU` 提前 `0.1s` 触发的微弱明暗/格线偏移提示（`inspector-launch` 背景预告法）。

### 方案三：Deep Integration（3–5 天）—— 连续世界画布推镜（`WorldPanStage`）与云端标杆体系重构
**目标**：彻底告别“单镜孤立构图”，让三科标杆与云端 AI 一键生成“长画布推镜 + 穿窗入微”的旗舰成片。
- **精确修改路径**：
  1. `d:\agent\study-video-studio\engine\src\stage\WorldPanStage.tsx` *(新建)* 与 `d:\agent\study-video-studio\engine\src\assets\scientific\cam-zoom-stage\CamZoomStage.tsx`
     - 参照 `hyperframes-launch/compositions/engine.html` 与 `s4-thesis.html` 穿窗转场，建立 DOM + SVG 混合的连续 2D 世界坐标系（如 1920×4320 多幕纵深画布或任意锚点相机列表 `keyframes: [{ x, y, scale }]`），镜头在跨镜（`carryOver: true`）时通过 `easeWhip` / `easeInOutQuad` 沿虚线通路与光点连线从“宏观全貌”平滑推入“微观局部”（或从“公式”推向“相图节点”）。
  2. `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx`、`d:\agent\study-video-studio\engine\src\episodes\Psych-Demo-E01\Episode.tsx`、`d:\agent\study-video-studio\engine\src\episodes\Bio-Demo-E01\Episode.tsx`
     - 重构三科 Gold Demo 为“无卡片盒 + Cut-the-Curve 切镜 + 连续世界推镜 + 编辑部大字金句”新标杆，供云端 AI 直接照抄。
  3. 云端文档与打包链路同步：
     - `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md` & `组件与版式速查.md`
     - `d:\agent\study-video-studio\packs\psych\docs\05_创意美学与动画师指南.md` & `组件与版式速查.md`
     - `d:\agent\study-video-studio\packs\bio\docs\05_创意美学与动画师指南.md` & `组件与版式速查.md`
     - `d:\agent\study-video-studio\scripts\build_cloud_bundle.py`（无需改逻辑或仅同步复制新文件到 `src/motion` / `src/stage`）
     - 写入硬性审美规则：禁止单屏堆砌多个圆角卡片盒；每集至少包含 1 处 `KineticHeadline` 观点爆发镜与 1 处 `CameraCut` / `WorldPanStage` 动势衔接。

---

## 5. Interactive HTML Demo Spec（可交互 HTML 迷你演示规格书）

本规格书专为 HTML 生成器设计，**零外部依赖**（纯内联 CSS + SVG + 原生 JS），用确定性时间驱动循环（`t ∈ [0, 5.6s]`）1:1 复现 `hyperframes-launches` 最核心的 3 组杀手级编舞，并支持在 `study-video-studio` 三套学科主题间实时切换对比效果。

### 5.1 演示架构与交互控制台
- **画布比例**：响应式 16:9 舞台（内坐标 `1920 × 1080`，`transform: scale(...)` 等比缩放居中），底部保留 `132px` 透明示意字幕安全带（验证出画裁剪不压字幕）。
- **顶部/底部悬浮控制条**：
  1. **Theme Switcher（三科一键换肤）**：
     - `Math (3b1b Dark)`：`bg: #0B0E14`, `accent: #38BDF8`, `accent2: #FBBF24`, `ink: #F1F5F9`, `hairline: rgba(148,163,184,0.22)`
     - `Psych (Editorial Light)`：`bg: #FAF9F6`, `accent: #1E3A5F`, `accent2: #C85A3A`, `ink: #1C2430`, `hairline: rgba(28,36,48,0.14)`
     - `Bio (Bauhaus Cream)`：`bg: #F1E9DA`, `accent: #1E4FA3`, `accent2: #E03C31`, `ink: #111111`, `hairline: rgba(17,17,17,0.18)`
  2. **Play / Pause + 进度条拖动（Scrubber）**：支持逐帧拖动验证无状态确定性。
  3. **0.25× Slow-Mo Toggle（慢放检视切点）**：专门用于看清 `t = 1.65s` 与 `t = 3.55s` 处的“切点矢量匹配与动态模糊衔接”。

### 5.2 核心缓动与滤镜配方（直接拷贝进 Demo `<script>`）
```js
// 1. HyperFrames 单一缓动家族 (01-ui-sting)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const EO = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(p)));      // 0.13s 锐利刹停
const EI = (p) => (p <= 0 ? 0 : Math.pow(2, 10 * (clamp(p) - 1)));     // 加速甩出
const easeInOut = (p) => (p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2)/2);

// 2. 阻尼对撞弹簧 (01-ui-sting L503)
const counterSpring = (t, amp = 24) =>
  t <= 0 ? 0 : amp * Math.exp(-t / 0.279) * Math.sin((2 * Math.PI * t) / 0.5);
```
```html
<!-- 3. 里程表末位纵向动态模糊滤镜 (01-ui-sting L186) -->
<svg width="0" height="0" style="position:absolute">
  <defs>
    <filter id="vsmear" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="0 2.2" />
    </filter>
  </defs>
</svg>
```

### 5.3 三幕分镜时间轴剧本（总长 `5.60s` 循环）

| 时间窗 | 幕次名称 | 还原的 HyperFrames 技法 | 精确视觉与数值配方 |
|---|---|---|---|
| **`0.00s – 1.85s`** | **Beat 1：编辑部大字破题 + 流光脉冲**<br>*(复刻 `thesis.html`)* | 静止背景外置 + 递减错峰滑入 + `background-clip: text` 流光扫色 + 微缩放脉冲 | - 背景层固定不动；7 个词组以向左递减初位移 `[280, 140, 80, 40, 20]` 配合 `EO`（`dur: 0.36s`，错峰 `0.06s`）落位；<br>- `1.05s` 时重点词激活 `background-size: 300% 100%` 渐变从 `100% -> 0%` 扫过，整体 `scale: 1 -> 1.015 -> 1` 脉冲；<br>- **`1.55s – 1.85s` 切点出画**：整组用 `EI` 向左加速甩出 `tx: 0 -> -900px`，叠加 `filter: blur(0 -> 14px)`。 |
| **`1.85s – 3.65s`** | **Beat 2：切点矢量承接 + 去框指标与 `vsmear` 计数**<br>*(复刻 `01-ui-sting` + `frame.md`)* | **Cut-the-Curve 同向承接** + 发丝线无框分栏 + 仅末位数字纵向动态模糊 | - **`1.85s` 切点承接**：不静止！Beat 2 容器以 `tx: +860px -> 0`、`blur(14px -> 0px)` 沿同一向左矢量用 `EO`（`dur: 0.42s`）刹停；<br>- 画面零圆角卡片盒，左侧仅一条 `2px` 顶线 + 标题 + 公式/结论，右侧超大等宽指标数字从 `00.0%` 滚向 `86.4%`，**小数点后末位数字挂载 `filter: url(#vsmear)`**，高位锐利、末位动态模糊；<br>- SVG 曲线同步用 `stroke-dashoffset` 配合 `EO` 绘出。 |
| **`3.65s – 5.60s`** | **Beat 3：穿窗放大 + 连续世界推镜 + 对撞落版**<br>*(复刻 `s4-thesis.html` + `engine.html`)* | **Zoom-Through Portal** + 长画布纵深滑移 + 双向阻尼对撞 + 字形流光锁标 | - `3.65s – 4.25s`：Beat 2 右侧嵌入式局部视窗（`360×220`）用 `easeInOut` 直接放大 `scale: 1 -> 3.2` 吞没全屏，其余元素在 `0.25s` 内让位退隐；<br>- `4.25s – 4.95s`：内部纵深画布沿一条虚线 SVG 连接轴平滑向下推镜 `ty: 0 -> -460px`，经过节点 A 后停在终幕 Lockup；<br>- `4.95s – 5.60s`：终幕标题上下两行以 `counterSpring(t - 4.95)` 反向轻撞复位（错开 `33ms`），同时一条 `skewX(-18deg)` 高光带通过 `mask` 仅从文字内部掠过。 |
