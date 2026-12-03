# Magic UI (`magicuidesign/magicui`) 调研与改造可行性报告

> **调研目标**：评估 [magicuidesign/magicui](https://github.com/magicuidesign/magicui) 在 `d:\agent\study-video-studio\`（Remotion 4 + React 18 + KaTeX + 弹性时间轴）教学视频引擎中的可用性，严格过滤「SaaS 霓虹卡片 / AI 套壳感」，只提炼真正能提升 **Math（暗黑 3b1b） / Psych（暖白期刊） / Bio（奶油包豪斯）** 质感、且能无痛移植为确定性逐帧动画的视觉原语。

---

## 1. Repo Fact Sheet（仓库事实表）

| 维度 | 核实结果（基于 GitHub API 与源码直读） |
|---|---|
| **仓库地址** | `https://github.com/magicuidesign/magicui` |
| **开源协议** | **MIT License**（`LICENSE.md`，允许自由拷贝、删改与商用移植） |
| **活跃度** | Stars **23,781**；默认分支 `main`；最近推送 `2026-12-01T23:48:30Z`（极度活跃） |
| **工程架构** | Turborepo + `pnpm@9.15.0` Monorepo；核心组件源码位于 `apps/www/registry/magicui/*.tsx`，清单定义于 `registry.json` 与 `apps/www/registry/registry-ui.ts` |
| **前端技术栈** | Next.js `16.4.6` · React `19.3.1` · Tailwind CSS `v4.3.5`（`@tailwindcss/postcss`）· `motion` `^12.23.12`（即 `motion/react`）· `tw-animate-css` |
| **主要第三方依赖** | `rough-notation`（`Highlighter`）、`cobe`（`Globe`）、`svg-dotted-map`（`DottedMap`）、`shiki`（`CodeComparison`）、`canvas-confetti`（`Confetti`）、`react-tweet`、`lucide-react`、`@radix-ui/*` |
| **分发形态** | **shadcn Copy-Paste Registry 模式**（非单一 npm 组件库包，每个组件独立 `.tsx` 文件，配合 `cn()` 工具函数） |

### 已核实组件全景盘点（`registry.json` 共 **79** 个 `registry:ui` 组件）

| 分类 | 数量 | 完整组件清单（来自 `registry.json`） | 代表性实现机制 |
|---|---:|---|---|
| **1. 背景纹理与氛围场** | 17 | `dot-pattern`、`grid-pattern`、`animated-grid-pattern`、`flickering-grid`、`hexagon-pattern`、`striped-pattern`、`interactive-grid-pattern`、`noise-texture`、`retro-grid`、`warp-background`、`particles`、`floating-3d-particles`、`meteors`、`light-rays`、`dither`、`ripple`、`glyph-matrix` | SVG `<pattern>`、`<feTurbulence>`、Canvas 2D / WebGL2（`dither`）、`motion.circle` |
| **2. 排版与文字动效** | 18 | `blur-fade`、`text-animate`、`dia-text-reveal`、`text-reveal`、`word-rotate`、`morphing-text`、`typing-animation`、`hyper-text`、`kinetic-text`、`text-3d-flip`、`line-shadow-text`、`aurora-text`、`animated-shiny-text`、`animated-gradient-text`、`sparkles-text`、`spinning-text`、`comic-text`、`video-text` | `motion.div`/`motion.span` 分词 `stagger`、CSS `linear-gradient` + `background-clip: text` |
| **3. 图表、通路与数据原语** | 10 | `animated-beam`、`number-ticker`、`highlighter`、`animated-circular-progress-bar`、`orbiting-circles`、`file-tree`、`dotted-map`、`globe`、`icon-cloud`、`code-comparison` | SVG `linearGradient` 扫光、`rough-notation` 手绘 SVG、`useSpring`、`cobe` WebGL |
| **4. 镜头、质感与流容器** | 7 | `backlight`、`progressive-blur`、`lens`、`glare-hover`、`pixel-image`、`marquee`、`animated-list` | SVG `feGaussianBlur` + `feColorMatrix`、`backdrop-filter` 阶梯遮罩、CSS `animation` |
| **5. SaaS 卡片、设备与社媒壳** | 15 | `magic-card`、`border-beam`、`neon-gradient-card`、`shine-border`、`bento-grid`、`safari`、`iphone`、`android`、`terminal`、`tweet-card`、`client-tweet-card`、`hero-video-dialog`、`avatar-circles`、`dock`、`confetti` | `offsetPath` 沿边框跑光、鼠标跟随径向渐变、浏览器/手机外框 |
| **6. 按钮、光标与滚动交互** | 12 | `shimmer-button`、`shiny-button`、`rainbow-button`、`pulsating-button`、`ripple-button`、`interactive-hover-button`、`animated-theme-toggler`、`pointer`、`smooth-cursor`、`scroll-progress`、`scroll-based-velocity`、`cool-mode` | CSS hover/伪元素扫光、`useScroll`、自定义鼠标弹簧追踪 |

*(注：仓库目录 `apps/www/registry/magicui/` 下另存在 `animated-subscribe-button.tsx` 等历史文件，但 `registry.json` 当前注册的 `registry:ui` 正式条目为以上 79 个。)*

---

## 2. Anti-AI-Slop 严选过滤：可用精品 vs 必须避坑的「AI 味」雷区

目前 `study-video-studio` 被吐槽「丑、一股子 AI 味儿」，核心病灶就在 `Layouts.tsx`（`CompareDual` / `OverviewZoom`）、`EditorialCard.tsx` 和 `FormulaBlock.tsx` 里大量出现的 **「圆角矩形白框/暗黑磨砂框 + 1.5px 边框 + 顶色条 + 大投影 + 圆点列表」**。如果盲目引入 Magic UI 的营销组件，只会雪上加霜。

### 2.1 Standout Anti-AI-Slop Gems（真正高级、适合教学视频的 8 个原语）

| Magic UI 原语 | 为什么它「没有 AI 味」且适合教学 | 适配学科 | 移植时必须剥离的杂质 |
|---|---|---|---|
| **`Highlighter`**<br>*(rough-notation 理念)* | 手绘荧光笔扫过、手绘下划线、手绘圆圈/括号标记——这是**学术批注、期刊划重点、粉笔圈注**的真实质感，**零卡片套壳**，直接作用在正文或公式旁白关键词上。 | **Psych**（首推）、**Bio** | 剥离 `rough-notation` 运行时 DOM 测量与 `ResizeObserver`；改用确定性伪随机（`hash()`）生成 SVG 抖动路径 + `strokeDashoffset` 由 `progress` 驱动绘制。 |
| **`AnimatedBeam`**<br>*(SVG 渐变脉冲通路)* | 相比我们现有的虚线箭头或 `TetherBeam.tsx` 偏硬核的四角瞄准框，`AnimatedBeam` 用一条极淡基线 + 柔和两端透明的渐变光脉冲沿贝塞尔曲线流动，像**神经突触传导 / 信息流**一样克制且流畅。 | **Psych**（脑区通路）、**Bio**（信号转导）、**Math**（状态反馈环） | 剥离 `useEffect` + `getBoundingClientRect` + `ResizeObserver` + `motion.linearGradient`；改为纯坐标 `(from, to, curvature)` + `progress` 控制 `<linearGradient gradientUnits="userSpaceOnUse">` 起止坐标。 |
| **`NumberTicker`**<br>*(等宽数字滚动计数)* | 解决目前 `EditorialCard`（`0%` / `100%`）和 `CoordinatePlane`（`+12.4°`）数字瞬间跳变的问题。配合 `tabular-nums` 等宽数字，能让量化结论**无框直出**地随语音同步递增/逼近真值。 | **Math**、**Psych**、**Bio** | 剥离 `useInView`、`setTimeout` 和 `useSpring` 物理延迟；改用 `progress` + `easeSnapOut` / `easeOutCubic` 纯函数插值 + `Intl.NumberFormat`。 |
| **`NoiseTexture`**<br>*(SVG 分形噪点)* | 纯 SVG `<feTurbulence>` + 去饱和 + 线性对比度。以 **3%–6% 极低不透明度**铺在舞台底层，立刻消除 CSS 径向渐变和纯色背景的「廉价塑料感」，让暗黑变成黑板/胶片、暖白变成棉纸。 | **全三科舞台底层** | 原版默认 `octaves={6}` + `noiseOpacity={0.6}` 太重且逐帧算力偏高；需调低到 `octaves={2~3}`、`slope={0.08}`、`opacity={0.04~0.07}`，或预先缓存 SVG Data URI 纹理。 |
| **`BlurFade` / `TextAnimate`**<br>*(微距模糊柔焦入场)* | 相比生硬的 `opacity + translateY(14px)` 卡片滑入，**仅 4–6px 的 `blur` 消散 + 微位移 + 逐词 `stagger`** 在大字号概念揭晓、双栏结论句上显得像纪录片字幕或 Keynote 级排版。 | **Psych**（论文金句）、**Math**（直觉发问） | 剥离 `motion.div`、`AnimatePresence`、`useInView`；用 `curves.ts` 的 `stagger` + `sub(u, ...)` 直接计算每词 `opacity`、`translateY` 和 `filter: blur(...)`。 |
| **`DotPattern` / `StripedPattern` / `HexagonPattern`**<br>*(克制的几何底纹)* | 纯 SVG `<pattern>`，无运行时动画负担。`EditorialStage` 目前是纯平 `#FAF9F6`，局部垫一层极淡径向渐隐 `DotPattern` 可建立视觉锚点；`StripedPattern` 可做**脑损伤区/No-FB 阶段阴影**；`HexagonPattern` 天然契合**生化分子/蜂窝结构**。 | **Psych**、**Bio**、**Math** | 禁用 `DotPattern` 的 `glow={true}`（内含 `Math.random()` + `motion.circle` 无限闪烁，既违反确定性又花哨）；仅保留静态 SVG `<pattern>` + 径向 SVG `<mask>`。 |
| **`Backlight`**<br>*(SVG 饱和外发光滤镜)* | 短小精悍（仅 30 行）：`feGaussianBlur` + `feColorMatrix saturate=4` + `feComposite over`。在暗黑 3b1b 舞台上给关键向量、特征值或核心公式加一层光学泛光，比僵硬的 CSS `box-shadow` 高级得多。 | **Math**（暗黑光效）、**Bio**（暗场高亮，慎用） | 仅用于暗色背景下的**核心焦点图形**，绝不套在文字卡片框上；注意 `blur` 值克制（`8–14`），避免过曝。 |
| **`DiaTextReveal`**<br>*(单次光带扫字揭晓)* | 一条柔和的色带横向扫过标题文字后回归正色，比常驻彩虹字高级得多。 | **全三科 S01 片头主标题** | 剥离 `animate()`、`useInView`、`measureWidths()` DOM 克隆；只保留其纯数学 `buildGradient(pos, colors, textColor)` 函数，由 `progress` 驱动 `pos`。 |

### 2.2 「Avoid These AI-Slop Clichés」避坑清单（坚决不引入）

以下组件不仅会严重拖累渲染稳定性，更会**直接制造或放大用户厌恶的「AI 味 / SaaS 落地页廉价感」**：

| 避坑组件 | 为什么在教学视频里是毒药 |
|---|---|
| **`BorderBeam` / `ShineBorder`** | **2024–2026 AI 模板头号重灾区**：沿着圆角矩形边框一圈圈跑霓虹流光。把它加到 `FormulaBlock` 或 `EditorialCard` 上，就是最典型的「AI 套壳科技感」，与 3Blue1Brown 和《Nature Reviews》美学背道而驰。 |
| **`NeonGradientCard` / `MagicCard`** | 粉紫/青蓝双色霓虹边框 + 鼠标悬停聚光灯卡片。视频里没有鼠标交互，只会变成俗气的暗黑 SaaS 定价卡。 |
| **`BentoGrid`** | 本质是把画面切碎成 4–6 个圆角小盒子——这正是我们当前要拆掉的 `GridShowcase` 卡片病，教学视频需要**单一视觉中心 + 连续空间演进**，不需要软件功能九宫格。 |
| **`AuroraText` / `AnimatedGradientText` / `AnimatedShinyText` / `SparklesText` / `LineShadowText` / `ComicText`** | 极光渐变字、闪粉星星字、漫画描边字——浓重的独立开发者广告/短视频营销味，瞬间摧毁学术可信度与 3b1b 黑板质感。 |
| **`RetroGrid` / `WarpBackground` / `Meteors`** | 80 年代蒸汽波透视网格、流星雨、扭曲虫洞背景——视觉噪音极大，抢夺公式与实验曲线的注意力。 |
| **`Safari` / `iPhone` / `Android` / `TweetCard` / `Dock` / `Confetti` / `ShimmerButton` / `RainbowButton` / `PulsatingButton` / `SmoothCursor`** | 浏览器壳、推文卡片、Mac Dock、彩带礼花、会呼吸的 CTA 按钮——属于 Web 产品宣传片套路，用于物理/数学/神经科学课程会显得非常割裂与业余（注：仅当未来拓展编程课时，`CodeComparison` / `Terminal` 才可能有参考价值）。 |

---

## 3. Integration Assessment（与 `study-video-studio` 引擎适配度评估）

### 3.1 Remotion 兼容性结论：**Pattern-Only / Pure-SVG Port（只移植算法与 SVG 构造，禁止直接安装原版）**

经核查 `d:\agent\study-video-studio\engine\package.json`，引擎当前仅依赖 `katex`、`react@18.3.1`、`react-dom@18.3.1`、`remotion@4.0.220`，**未安装** `tailwindcss`、`motion`（framer-motion）、`rough-notation`、`clsx`、`tailwind-merge`。

如果直接拷贝 Magic UI 源码或 `npm install` 其依赖，会在 Remotion 逐帧渲染与云端 `.zip` 工作流中触发 **4 个致命工程陷阱**：

1. **陷阱一：`motion/react` 基于真实时钟与 `useInView`，违反 Remotion 帧确定性**
   - 源码实测：`AnimatedBeam`、`BlurFade`、`TextAnimate`、`NumberTicker`、`BorderBeam` 均使用 `motion` 的 `animate` / `useSpring` / `useInView` / `setTimeout`。
   - 后果：Remotion headless Chrome 渲染并不是按 30fps 实时播放，而是并发抽帧、慢速光栅化。基于 wall-clock `duration` 和 `requestAnimationFrame` 的动画会在成片中**卡死在第一帧、倍速乱跳、或不同渲染切片间状态错乱**。
2. **陷阱二：源码高频出现 `Math.random()`，破坏可重复渲染红线**
   - 源码实测：`DotPattern`（`glow` 模式用 `useState(() => Math.random())`）、`AnimatedGridPattern`（`getPos` 调 `Math.random()`）、`FlickeringGrid`（`setupCanvas` 与 `updateSquares` 调 `Math.random()`）、`LightRays`（`createRays` 调 `Math.random()`）。
   - 后果：直接违反 `engine/src/lib/anim.ts` 声明的硬约束（*「不使用随机数……同一帧永远得到同一结果，可从任意帧独立渲染」*）。在 Remotion 多 Tab 并行渲染时，同一场戏的前半段与后半段会出现闪烁跳变。必须全部替换为 `anim.ts` 的 `hash(n, seed)`。
3. **陷阱三：`useEffect` + `ResizeObserver` + `getBoundingClientRect()` 在第 0 帧易失灵**
   - 源码实测：`AnimatedBeam` 依赖 `useEffect` 读取 `containerRef` / `fromRef` / `toRef` 的 DOM 矩形来拼 SVG `pathD`；`Highlighter` 靠 `useLayoutEffect` + `ResizeObserver` 重绘 `rough-notation`；`DiaTextReveal` 克隆幽灵节点测量像素宽度。
   - 后果：在 Remotion 单帧截图（如 `render_contact_sheet.py`）中，首帧可能出现连线未生成（空 `pathD=""`）或坐标未对齐 SVG `viewBox` 缩放的问题；而在我们现有的 `BrainSchematic.tsx`、`PathwayMap.tsx`、`CoordinatePlane.tsx` 中，所有节点本来就是纯 SVG 逻辑坐标，**根本不需要 DOM 测量**。
4. **陷阱四：SVG 滤镜与多层 `backdrop-filter` 的 Headless Chrome 渲染性能开销**
   - `NoiseTexture` 的 `<feTurbulence numOctaves="6">` 在 1920×1080 画布上每帧都会触发软件光栅化开销；`ProgressiveBlur` 叠加 8 层 `backdrop-filter: blur(...)` 在无独立显卡或 SwiftShader 环境下会明显拖慢单集出片速度，且易产生半透明色带（banding）。必须降阶优化（`octaves={2~3}` 或静态预渲染平铺图）。

### 3.2 与三大学科包及 `Layouts.tsx` 的精确映射

- **Math 包（`engine/src/packs/math/` — 暗黑 3b1b `#0B0E14`）**
  - 痛点对齐：`FormulaBlock.tsx` 目前包了一层 `MATH_C.surface` 圆角灰蓝卡片 + `border` + `boxShadow`（`borderRadius: 16`），像后台弹窗而非 3b1b 黑板。
  - 引入方案：去掉外框套壳，用纯黑板直出 + 极微弱 `NoiseTexture` 消除纯色死板 + 移植 `Backlight` 给激活公式行/向量加光学泛光 + 移植 `NumberTicker` 实时滚动显示手部角度/误差值。
- **Psych 包（`engine/src/packs/psych/` — 暖白期刊 `#FAF9F6`）**
  - 痛点对齐：`EditorialCard.tsx`（白底圆角框 + 4px 顶色条 + 阴影）和 `CognitiveFlow.tsx`（整张大图还套了一层 `rect rx={16}` 外框，内部节点又套框，形成「框中框」）。
  - 引入方案：拆掉 `EditorialCard` 的阴影盒，改成期刊**顶细线 + 大号衬线/无衬线字重对比 + `RoughHighlight` 手绘批注**；`BrainSchematic.tsx` 现有的 13 脑区通路用移植版 `SignalBeam`（`AnimatedBeam` 理念）替代生硬虚线；`GroupStatPlot` 的数值用 `NumberTicker` 计数；病灶/排除区可用 `StripedPattern` 填充。
- **Bio 包（`engine/src/stage/BauhausStage.tsx` & `engine/src/annot/`）**
  - 痛点对齐：`PathwayMap.tsx` 的列车推进点偏几何工业风，`TetherBeam.tsx` 的四角锁框偏 HUD 战术风。
  - 引入方案：为 `PathwayMap` / `TraceFlow` 增加可选的 `SignalBeam` 柔和渐变脉冲流样式；用 `HexagonPattern`（淡墨 4% 透明度）作分子/细胞切面局部底纹。
- **跨学科骨架（`engine/src/layouts/Layouts.tsx`）**
  - 痛点对齐：`CompareDual`（第 284–300 行）和 `OverviewZoom`（第 424–443 行）强制套上了 `borderRadius: 14`、`border` 和重 `boxShadow`，是跨学科「AI 卡片味」的最大源头。
  - 引入方案：提供 `variant="editorial" | "card"`（默认改为无框：`hairline` 中线分隔 + 顶色细线 + 开放式留白），一键去掉所有双栏卡片外壳。

### 3.3 四维评分（1–5 分）

| 评估维度 | 评分 | 诚实说明 |
|---|:---:|---|
| **Visual Impact（视觉提升）** | **3.5 / 5** | 若照单全收只有 `2/5`（大量 SaaS 炫光垃圾）；但严格筛选出 `Highlighter`、`AnimatedBeam`、`NumberTicker`、`NoiseTexture`、`BlurFade`、`Backlight` 这 6–8 个原语后，对去「卡片味」和提升学科高级感能达到 **4.5 / 5**。 |
| **Integration Effort（接入成本）** | **3.0 / 5** | 无法 `npm install` 直接用。每个入选组件都必须剥离 `motion/react`、Tailwind 类名、`ResizeObserver` 和 `Math.random()`，重写为 40–90 行由 `progress` 驱动的纯 React/SVG 原语。工作量可控，但需要手工精修。 |
| **Remotion Fit（Remotion 契合度）** | **2.0 / 5** *(原版)*<br>**5.0 / 5** *(移植后)* | 原版几乎全部踩中 wall-clock / `useInView` / `Math.random()` 雷区，直接跑会渲染事故；但因为 Magic UI 的视觉核心大多是**极简 SVG 与 CSS 算法**，移植成 `progress` 驱动后，与 `useElasticTimeline` + `curves.ts` **100% 契合**。 |
| **Cloud-AI Friendliness（云端 AI 友好度）** | **4.5 / 5** | 移植后的原语全部**零外部 npm 依赖**、不膨胀 `dist/*.zip` 体积。云端编导 AI 只需传语义化 Props（例如 `<RoughHighlight action="underline" progress={p}>` 或 `<SignalBeam from={...} to={...} progress={p}>`），极难写歪。 |

---

## 4. 三档落地改造方案（Concrete Adoption Proposals）

> 以下所有文件路径均已核对 `d:\agent\study-video-studio\` 现有结构，可按节奏分批推进。

### 方案 A · Quick Win（1–2 小时）：去卡片套壳 + 舞台纸张/黑板微肌理
- **目标**：不增加任何复杂动画逻辑，立竿见影地消掉当前最刺眼的「AI 圆角投影盒子」和平面塑料感。
- **改动路径**：
  1. 新建 `d:\agent\study-video-studio\engine\src\stage\Textures.tsx`：基于 Magic UI `NoiseTexture`、`DotPattern`、`StripedPattern` 思路，编写零依赖、低开销（`numOctaves={2}`）的纯 SVG `StageGrain` 与 `RadialDotMask`、`DiagHatchDef`。
  2. 修改 `d:\agent\study-video-studio\engine\src\packs\math\DarkBoardStage.tsx` 与 `d:\agent\study-video-studio\engine\src\packs\psych\EditorialStage.tsx`：挂载极轻量的 `StageGrain`（不透明度 `0.035–0.05`）和局部径向渐隐点阵。
  3. 修改 `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx`：为 `CompareDual` 与 `OverviewZoom` 增加 `frameless`（默认开启）模式，去掉 `borderRadius: 14` 与 `boxShadow`，改用杂志级 `1px hairline` 纵线 + 顶部 `3px` 语义色条 + 开放留白。
  4. 修改 `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx` 与 `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx`：将默认样式从「带阴影的圆角盒子」改为「无底色/极轻左色线（`borderLeft`）+ 空气感间距」，保留 `boxed` 兼容参数防旧集破坏。

### 方案 B · Medium Upgrade（0.5–1 天）：移植 `NumberTicker`、`RoughHighlight` 与 `BlurFade` 到 Motion V2
- **目标**：用高质感排版细节替代生硬的矩形框强调，尤其大幅提升 Psych 期刊风与 Math 数字推演的表现力。
- **改动路径**：
  1. 新建 `d:\agent\study-video-studio\engine\src\motion\text\NumberTicker.tsx`：纯函数驱动（`progress`、`from`、`to`、`decimals`、`suffix`、`easing = 'snapOut'`），强制 `fontVariantNumeric: 'tabular-nums'`。
  2. 新建 `d:\agent\study-video-studio\engine\src\motion\text\RoughHighlight.tsx`：借鉴 Magic UI `Highlighter`（`rough-notation` 笔触效果），利用 `engine/src/lib/anim.ts` 的 `hash()` 生成确定性的手绘波浪下划线 / 荧光笔半透明斜角底 / 圈注椭圆，通过 `strokeDasharray` / `clipPath` 随 `progress` 丝滑画出。
  3. 新建 `d:\agent\study-video-studio\engine\src\motion\entrance\BlurFade.tsx`：纯内联样式实现（`opacity` + `translateY` + `filter: blur(...)`），接入 `engine/src/motion/curves.ts` 的 `stagger` 级联。
  4. 在 `d:\agent\study-video-studio\engine\src\motion\index.ts` 导出上述三个组件，并在标杆集 `d:\agent\study-video-studio\engine\src\episodes\Psych-Demo-E01\Episode.tsx`、`d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` 与 `GroupStatPlot.tsx` 中实装替换。

### 方案 C · Deep Integration（1–2 天）：坐标驱动 `SignalBeam` 与 `BacklightFilter` 统一通路引擎
- **目标**：把 Magic UI 最惊艳的 `AnimatedBeam` 与 `Backlight` 深度融入神经通路、生物信号转导与数学闭环图，彻底升级可视化语言，并同步到云端 AI 生产链路。
- **改动路径**：
  1. 新建 `d:\agent\study-video-studio\engine\src\motion\path\SignalBeam.tsx`：基于 `engine/src/motion/path/bezier.ts` 几何能力，按 SVG 坐标 `(from, to, curvature)` 绘制半透明基线 + 由 `progress` 驱动的 `<linearGradient gradientUnits="userSpaceOnUse">` 动态扫光脉冲（支持双向、多脉冲、脉冲宽度与衰减可控，零 `ResizeObserver`）。
  2. 新建 `d:\agent\study-video-studio\engine\src\motion\fx\BacklightFilter.tsx`：封装 Magic UI `Backlight` 的 `feGaussianBlur` + `feColorMatrix` + `feComposite` 滤镜组，专供 `DarkBoardStage` 内的重点数学对象发光使用。
  3. 升级 `d:\agent\study-video-studio\engine\src\packs\psych\BrainSchematic.tsx`、`d:\agent\study-video-studio\engine\src\packs\psych\CognitiveFlow.tsx`（去掉外层大矩形框，节点轻量化 + `SignalBeam` 连接）及 `d:\agent\study-video-studio\engine\src\annot\PathwayMap.tsx`。
  4. 同步更新元数据与云端文档：
     - `d:\agent\study-video-studio\engine\src\motion\motions.json`
     - `d:\agent\study-video-studio\packs\psych\docs\组件与版式速查.md`
     - `d:\agent\study-video-studio\packs\math\docs\组件与版式速查.md`
     - 运行 `scripts/build_cloud_bundle.py --all` 重新打包纯净云端 `.zip`。

---

## 5. Interactive HTML Demo Spec（交互式精修预览方案）

为直观验证「**去掉 SaaS 卡片盒子后，Magic UI 精选原语在教学视频中的真实高级感**」，建议 HTML Builder 构建一个**零卡片、可拖动时间轴（模拟 Remotion `useCurrentFrame()`）的单文件交互式 Demo**。

### 5.1 展示主题与双模式切换
- **场景题材**：复用 `Psych-Demo-E01` 的经典教学内容——**《盲视（Blindsight）：主观看不见 vs 行为零碰撞》**。
- **风格开关**：顶部提供一个极简胶囊切换器，支持一键对比：
  1. **Psych 期刊暖白模式**（`#FAF9F6` 纸底 + 墨蓝 `#1E3A5F` / 陶土红 `#C85A3A` / 鼠尾草绿 `#2F7668`）
  2. **Math 3b1b 暗黑黑板模式**（`#0B0E14` 深空底 + 青 `#38BDF8` / 琥珀 `#FBBF24` / 珊瑚 `#FB7185`）

### 5.2 舞台结构（16:9 画布，严格零圆角阴影卡片）
1. **底层纹理（`NoiseTexture` + `DotPattern` 移植）**：
   - 全屏 SVG `<feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2">` 叠加 `opacity: 0.045` 纸张/黑板噪点。
   - 中央机制区背后铺一层 `18px` 间距的 SVG `DotPattern`，通过 SVG `<radialGradient>` 遮罩实现四周自然消隐，没有任何矩形边界。
2. **左上与顶栏排版（`BlurFade` + `RoughHighlight` 移植）**：
   - 主标题与核心论断直接浮在背景纸面上，仅用 `1px` 细眉标线定位。
   - 当时间轴进度 `u` 推进到 `0.15–0.40` 时，关键词「**完全失明**」下方自动由左向右画出一条微抖动的手绘 SVG **陶土红波浪下划线**；关键词「**绕过障碍**」被一条倾斜 `1.5°` 的半透明 **鼠尾草绿荧光笔色带**从左至右刷亮（`clip-path: inset(0 (1-p)*100% 0 0)`）。
3. **中央机制主视觉（`SignalBeam` — 移植 `AnimatedBeam`）**：
   - 左侧 `Retina（视网膜）`、中继 `LGN` / `SC + Pulvinar`、右侧 `V1（受损）` 与 `MT / Amygdala（通路完好）` 直接以极简圆环节点悬浮在点阵之上（无外框盒子）。
   - **损伤通路**（`Retina -> LGN -> V1`）：在 `V1` 前方用 `StripedPattern` 斜线纹理标出病灶，连线呈暗淡虚线并在断口处终止。
   - **绕行通路**（`Retina -> SC -> Pulvinar -> MT`）：一条优雅的三次/二次贝塞尔 SVG 曲线，底层 `1.5px` 低透明路径 + 顶层 `3px` `<linearGradient gradientUnits="userSpaceOnUse">` 亮色光束随进度 `u` 周期性流动；在暗黑模式下开启 `Backlight` SVG 发光滤镜。
4. **右侧无框量化对比（`NumberTicker` 移植）**：
   - 仅用一根 `1px` 竖向 `hairline` 分隔，上下两组超大号 `tabular-nums` 等宽数字直接落在画布上：
     - **主观可见度**：`0%`（配陶土红微标）
     - **盲视野运动方向判断准确率**：随 `u` 从 `0.30` 到 `0.78` 按 `easeSnapOut(t) = 1 - (1 - t)^5.6` 丝滑跳表到 **`86.4%`**（鼠尾草绿）。

### 5.3 交互控制栏（验证 Remotion 确定性）
- 底部悬浮一条精简控制台：
  - **Play / Pause** 按钮（按 30fps 推进 `frame: 0 -> 180`）
  - **Frame Scrubber 滑块（`0 – 180 f`，`u = frame / 180`）**：任意来回拖动滑块，所有 `BlurFade` 模糊度、`RoughHighlight` 笔迹长度、`SignalBeam` 渐变光束坐标、`NumberTicker` 数值**必须 100% 逐帧确定、无抖动、无状态残留**——直接模拟 Remotion `useCurrentFrame()` 的核心工作机制。
