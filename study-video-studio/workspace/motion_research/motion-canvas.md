# Motion Canvas (`motion-canvas/motion-canvas`) 深度调研与 Study Video Studio 融合评估报告

> **调研目标**：评估开源程序化动画引擎 **Motion Canvas** 如何帮助 `d:\agent\study-video-studio\` 消除“AI 卡片套壳感”、补齐丝滑连续的演进动画流，并论证「提取编排与视觉范式移植到 Remotion」与「建立并行 Motion Canvas 渲染轨」两条路线的可行性。

---

## 1. 仓库事实清单（Repo Fact Sheet）

| 维度 | 已核实事实 |
|---|---|
| **仓库地址** | `https://github.com/motion-canvas/motion-canvas` |
| **开源协议** | **MIT License**（`spdx_id: MIT`） |
| **社区规模与活跃度** | 20,650+ Stars / 992 Forks；持续维护活跃（`main` 分支最近推送 `2026-07-02`），当前核心包版本 `3.17.2` |
| **技术栈** | TypeScript Monorepo（Lerna + npm workspaces）、Vite 4.5、Canvas 2D 渲染器、自定义 TSX/JSX 运行时（非 React！）、Preact + `@preact/signals`（仅用于可视化编辑器 `@motion-canvas/ui`）、`chroma-js`、`mathjax-full`、`@codemirror/language` + `@lezer/*`、`parse-svg-path` |
| **Monorepo 包结构** | `core`（`@motion-canvas/core`）、`2d`（`@motion-canvas/2d`）、`ui`（`@motion-canvas/ui`）、`player`（`@motion-canvas/player`）、`ffmpeg`（服务端导出）、`vite-plugin`、`create`、`template`、`examples`、`docs`、`e2e`、`internal` |

### 核心原语与组件清点（经源码核实）

1. **协程流式时间线（`packages/core/src/flow/`）**
   - 并行与串行编排：`all(...tasks)`（全部并发并 `join`）、`any(...tasks)`（任一完成即推进）、`chain(...tasks)`（顺序衔接，支持混入回调）、`sequence(delay, ...tasks)`（固定步长错峰启动但不等待前项结束）。
   - 延时与音画对点：`waitFor(seconds, after?)`、`waitUntil(event, after?)`（挂接 `useDuration(event)`，在编辑器时间轴上生成可拖拽的时间事件标记）。
   - 循环与调度：`loop`、`loopFor`、`loopUntil`、`delay`、`every`、`run`、`noop`。
2. **补间与物理弹簧（`packages/core/src/tweening/`）**
   - `tween(seconds, onProgress, onEnd?)`：基于生成器线程时间（`useThread().fixed`）逐帧推进的底层补间。
   - `spring(springConfig, from, to, settleTolerance?, onProgress, onEnd?)`：120Hz 固定步长 Hooke 定律（$F = -kx - cv$）积分求解器，内置预设如 `PlopSpring`、`SmoothSpring`，并支持 `makeSpring(mass, stiffness, damping, initialVelocity?)`。
   - `timingFunctions.ts`：完整 `easings.net` 曲线族（`easeIn/Out/InOut` 的 Sine/Quad/Cubic/Quart/Quint/Expo/Circ/Back/Elastic/Bounce 与 `linear`）。
3. **细粒度响应式信号（`packages/core/src/signals/`）**
   - `createSignal(initialOrGetter)`、`createComputed`、`createEffect`、`createDeferredEffect`、`SignalContext`、`Vector2SignalContext`、`CompoundSignalContext`。
   - **双向信号语法**：无参调用读值（`node.opacity()`），传单参瞬时赋值（`node.opacity(1)`），传双/三参返回 `ThreadGenerator` 直接补间（`yield* node.opacity(1, 0.8, easeOutCubic)`），且支持链式 `.to(...)`、`.wait(...)`、`.back(...)`。
4. **2D 舞台与图形节点（`packages/2d/src/lib/components/`）**
   - 基础与几何：`Node`、`View2D`、`Shape`、`Rect`、`Circle`、`Polygon`、`Line`、`Ray`、`Grid`。
   - 曲线与样条：`Curve`（统一支持 `start`/`end` 百分比裁剪、`startOffset`/`endOffset`、`startArrow`/`endArrow`、`getPointAtPercentage`）、`Spline`（自动贝塞尔手柄 + `smoothness` 调节或子 `<Knot>` 控制）、`Bezier`、`CubicBezier`、`QuadBezier`、`Path`。
   - 排版与工程内容：`Layout`（Canvas 2D 内置 Flexbox 级自适应布局，支持 `layout`、`direction`、`gap`、`padding`、`grow` 实时补间）、`Txt`、`TxtLeaf`、`Code`（及旧版 `CodeBlock`）、`Latex`、`SVG`、`Icon`、`Img`、`Video`。
   - 摄像机：`Camera`（内置 `scene` 子树、`zoom`、`centerOn(posOrNode, duration)`、`followCurve(curve, duration)`、`followCurveWithRotation`、`followCurveReverse`、`reset(duration)`）。
5. **代码 Diff 与 LaTeX 变形引擎（`packages/2d/src/lib/code/` & `SVG.ts` / `Latex.ts`）**
   - `Code` + `LezerHighlighter` + `patienceDiff`（Patience Diff 行级/词级匹配算法）+ `CodeSelection` + `DrawTokenHook`（逐 token 自定义 Canvas 绘制滤镜、模糊与透明度）。
   - `Latex` 基于 `mathjax-full` 编译为 SVG 后交由 `SVG.getTransformDiff` / `applyTransformDiff` / `generateTransformer` 按字符或 `{{...}}` 分组 ID 做位置、缩放、路径与颜色连续补间。
6. **可视化编辑器与导出（`packages/ui/` & `packages/ffmpeg/`）**
   - `@motion-canvas/ui` 提供浏览器实时预览、音频波形轨道（`AudioTrack.tsx`）、`waitUntil` 事件拖拽轨道（`LabelTrack.tsx`）、节点属性检查器与导出面板；`@motion-canvas/ffmpeg` 通过 Vite 中间件将浏览器渲染帧管道送入 FFmpeg 成片。

---

## 2. 反“AI 套壳感”的美学与动效精华（Gems）

当前 `study-video-studio` 的“AI 味 / 卡片套壳重”在源码中有明确根源：`engine/src/layouts/Layouts.tsx`（`CompareDual`、`OverviewZoom`）与 `FormulaBlock.tsx`、`EditorialCard.tsx` 普遍采用 `borderRadius: 12–16` + `border` + `borderTop: 4px` + `boxShadow` 的多层矩形盒子嵌套（仅一个 `FormulaBlock` 就存在外卡、行卡、底部图例胶囊三层边框），且 `Episode.tsx` 以 `if (sid === 'S01')` 按镜头整体切换 React 树，缺少跨镜头的物理连续性。Motion Canvas 提供了以下 5 个高度契合教学片的美学范式：

### 2.1 无框黑板直出 + 项级原位变形（`Latex` `{{token}}` Morphing）
- **做法**：在 `packages/examples/src/scenes/tex.tsx` 中，公式不装入任何卡片容器，而是直接悬浮于背景之上；通过 `['y', '=', '{{a}}{{x^2}}']` → `['y', '=', '{{c}} + {{a}}{{x^2}} + {{bx}}']` → `['y', '=', '{{a}}{{x^2}} + {{bx}} + {{c}}']` 的写法，保留公共符号（如 `y`、`=`、`x^2`）平滑平移重组位置，新增项淡入、删除项淡出。
- **反套壳价值**：数学推导的本质是“符号流动与重组”，而非“把新方程塞进一张新圆角卡片”。在 `DarkBoardStage`（`#0B0E14`）下，无框公式直接浮在径向深蓝黑板上，瞬间回归 3Blue1Brown 的纯粹黑板质感。

### 2.2 语义级代码演进与焦点景深（`Code` + `patienceDiff` + `drawHooks`）
- **做法**：`Code` 组件使用 `patienceDiff` 计算前后代码差异，配合 `code.replace(lines(...), ...)`、`code.remove(word(...))`、`findAllRanges(/regex/gi)`，把修改前后的相同 token 平移到新行新列，而不是整块替换闪烁；更惊艳的是 `DrawHooks.token`（`packages/2d/src/lib/components/Code.ts`），它把 `selection` 权重 `[0..1]` 直接传给每个 token，可对非焦点代码施加 `ctx.filter = blur(3px)` 与 `globalAlpha = 0.45`，把焦点代码推向绝对清晰。
- **反套壳价值**：彻底告别“左右两张对比卡片贴两段静态代码”，适合算法、计算神经科学模型代码、公式伪代码讲解。

### 2.3 样条导轨与摄像机跟随（`Spline` + `Camera` 世界空间漫游）
- **做法**：在 Motion Canvas 中，整个舞台是一个大画布，`<Camera>` 包裹世界节点，通过 `camera().centerOn(node, 1.2)`、`camera().zoom(1.8, 1.2)` 和 `camera().followCurve(spline, 2.0)` 在局部细节与全局概览间平滑推拉摇移；而 `Spline` 通过 `Curve.start` / `Curve.end`（`0..1`）做矢量擦除生长，再用 `getPointAtPercentage(t)` 驱动游标或镜头沿弧长匀速巡航。
- **反套壳价值**：目前 `Layouts.tsx` 中的 `OverviewZoom` 靠“左上角硬切一个圆角小缩略图窗”表现局部与整体关系；换成虚拟摄像机推拉（Pan & Zoom），空间关系不言自明且完全不需要额外悬浮窗。

### 2.4 信号驱动的“活版式”与数据联动（Reactive Signals + `Layout` Flexbox Tween）
- **做法**：`node-signal.tsx` 中仅声明一个核心信号 `const radius = createSignal(3)`，其余全部是纯函数依赖（`area`、圆直径、虚线矢量终点、数值标签坐标、文字内容），随后只需一行 `yield* radius(4, 2).to(3, 2)`，几何体、标尺箭头和文字数值就会零延迟同步变形；`layout.tsx` 则展示 `<Layout layout gap={10}>` 内的 `grow` 属性可直接做动画补间（`all(colB().grow(1, 0.8), colA().grow(2, 0.8))`），实现无边框的构图比例呼吸变化。
- **反套壳价值**：替代“静态标题 + 静态左卡 + 静态右卡”，用单一参数驱动图形、公式与注释文字的耦合联动，是消灭“PPT 拼接感”的核心心法。

### 2.5 口播锚点驱动编排（`waitUntil('cue')` + 音频波形对齐）
- **做法**：代码里不写死硬编码秒数等待，而是写 `yield* waitUntil('drop')`；引擎在音频波形轨道上方暴露名为 `drop` 的可拖拽标签，配音时长变化时，无需改动画逻辑代码即可拖动标签（或写入 `.meta` 时长配置）完成重新对齐。
- **与我们的契合度**：这与 `elasticTimeline.ts` 中的 `cues: [{ id, atWord, atRatio }]` + `cueWindow(shot, u, 'drop')` 思想高度同源，只是 Motion Canvas 把“时间推进”写成了可读性极高的线性剧本（生成器顺序流）。

---

## 3. Study Video Studio 整合可行性评估

### 3.1 Remotion 兼容性定性
- **核心结论**：**Pattern-Only（核心设计/编排范式移植） + Optional Separate Pipeline（可选并行渲染轨）**。
- **绝对不能“直接原生嵌入（Not Native）”的原因**：
  1. **JSX 冲突**：`@motion-canvas/2d` 使用自研 Canvas 2D 节点类的自定义 JSX 运行时（`@motion-canvas/2d/jsx-runtime`），与 Remotion 的 `React 18` DOM/SVG Virtual DOM 完全不兼容，无法在同一个 `.tsx` 文件里混用 `<MotionCanvasRect>` 和 `<DarkBoardStage>`。
  2. **求值模型对立**：Remotion 要求组件是**无状态纯函数**，必须支持随机跳跃到任意 `frame`（`useCurrentFrame()`）；Motion Canvas 的 `ThreadGenerator` 是**有状态协程生成器**（内部靠 `yield` 推进信号状态，回溯或跳跃需要从第 0 帧快速步进或缓存帧快照）。

### 3.2 与当前 `Remotion + elasticTimeline.ts` 架构对比

| 维度 | 当前 `Remotion + elasticTimeline.ts` | Motion Canvas 架构 | 对本项目的启示 |
|---|---|---|---|
| **镜头连续性** | 按 `shotId` 条件分支渲染（`if (sid === 'S01')`），跨镜易断开重构 | 跨镜持久化场景树，节点通过 `createRef` 全程留存变形 | 我们在 Remotion 中应引入**跨镜持久舞台层**，减少每镜销毁重建 |
| **时序表达** | `sub(u, 0.04, 0.78)` / `cascade(u, {...})` 无状态切片，极稳、易被云端 AI 一次性写对 | `yield* chain(all(...), sequence(...), waitUntil(...))` 读起来像分镜剧本 | 可以在 `elasticTimeline.ts` 之上写一个**纯函数编译型 `timelineDSL`**，既有 `chain/stagger/all` 语义又输出无状态区间 |
| **物理与数学渲染** | `katex`（纯 DOM/HTML，静态排布）+ 21 个独立 SVG Motion V2 组件 | `mathjax-full`（全矢量 SVG path 可拆解补间）+ `Canvas 2D` + 120Hz `spring` | KaTeX 也可通过给公式项加固定 class/id（或切 SVG/路径映射）在 Remotion 内实现**项级平滑位移缩放** |
| **云端 AI 友好度** | 极高：JSON + 纯 React 函数，`tsc` 与 `validate_episode.py` 门禁成熟 | 中等：生成器副作用多、Ref 可变状态容易写漏 `yield*` 或出现节点残留 | 云端 AI 主力产线应**坚守 Remotion**，把 Motion Canvas 精华降维成无状态 React/SVG 原语 |

### 3.3 面向三大学科包的视觉映射
- **Math（暗黑 3b1b `#0B0E14`）**：**契合度最高**。直接吸收“无框公式 + 项级原位变形 + 信号耦合几何 + 虚拟摄像机推拉”，彻底拆掉 `FormulaBlock.tsx` 的三层边框盒子，保留左侧微弱竖线或仅靠高亮与光晕区分激活行。
- **Psych（暖白期刊 `#FAF9F6`）**：吸收**无边框社论网格排版（Editorial Grid）**与**渐进文字高亮/下划线**，改造 `EditorialCard.tsx` 和 `Layouts.tsx` 中的 `CompareDual`（由“两张圆角阴影白卡”改为“Nature/Economist 杂志式细顶线 + 留白分割 + 随口播流动的指标数字”），配合 `Camera` 式局部放大机制替代悬浮框。
- **Bio（奶油包豪斯 `#F1E9DA`）**：`BauhausStage.tsx` 的 SVG + Motion V2（`FollowPath`、`DockLock`）底子本就偏无框工程制图；最适合吸收 Motion Canvas 的 **`Spline` 平滑导管 + `Spring` 机械物理微震**与**多阶段 `sequence`/`chain` 连招时序表**，让生物通路和分子对接不再像生硬分段。

### 3.4 四维量化评分（1–5 分）

| 评估维度 | 评分 | 理由 |
|---|---|---|
| **Visual Impact（视觉冲击力）** | **5 / 5** | 无框数学变形、焦点景深 Code Diff、摄像机漫游、120Hz 弹簧与信号耦合是 3b1b 级顶流科普的标配质感，直接治本“AI 卡片味”。 |
| **Integration Effort（集成成本）** | **2 / 5** | 若仅移植范式到 Remotion 成本适中（3–4 天）；但若完整接入 Motion Canvas 双轨渲染（Vite + 中文字体/KaTeX 重配 + FFmpeg 管道 + 剧本转译器），工程复杂度高。 |
| **Remotion Fit（Remotion 契合度）** | **2 / 5** | 底层渲染模型互斥（Canvas 2D 有状态生成器 vs React DOM/SVG 无状态逐帧函数），无法直接 `npm install` 混写，必须以“模式移植”为主。 |
| **Cloud-AI Friendliness（云端 AI 友好度）** | **3 / 5** | 原生 Motion Canvas 生成器语法直观但状态管理易出错、不适合直接塞进极简云端 `.zip`；但将它的 **“无框排版 + 声明式 `all/chain` 时序辅助 + `FormulaMorph` 组件”** 封装进 Remotion 后，云端 AI 友好度可达 **4.5 / 5**。 |

### 3.5 诚实踩坑预警（Pitfalls）
1. **切忌把 Motion Canvas 运行时硬塞进 Remotion**：在 React 组件里跑 `GeneratorScene` 极易破坏 Remotion 并发多 Worker 渲染的确定性（`renderMedia` 会把帧切片分发给多个浏览器 tab 并随机 seek）。
2. **中文字体与 LaTeX 生态差异**：Motion Canvas 内置 `mathjax-full` 走 Canvas 绘制 SVG，而我们现有环境深度优化了 `katex` 与 `"Noto Sans SC"`；若走并行轨，中文长字幕断行、混排与 GPT-SoVITS 字幕条需要重新造一套舞台壳。
3. **云端 `.zip` 体积与心智负担**：`scripts/build_cloud_bundle.py` 的核心优势是“单科纯净极简协议 + 3 条硬门禁”。任何新引入的抽象如果不能用 1 页文档说清，云端 AI 就会回退成自己乱写 CSS 卡片。

---

## 4. 三阶落地改进方案（Adoption Proposals）

### 方案 A：Quick Win（1–2 天）——“去框减噪 + 排版呼吸感重构”
> 直接消除当前最扎眼的“AI 卡片套壳味”，零新增依赖，100% 兼容现有云端 `.zip`。

- **精准修改目标路径**：
  - `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx`
  - `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx`
  - `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx`
  - `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md` 与 `d:\agent\study-video-studio\packs\psych\docs\05_创意美学与动画师指南.md`
  - `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` 与 `Psych-Demo-E01\Episode.tsx`
- **具体改法**：
  1. **拆掉 `FormulaBlock.tsx` 的三层卡片框**：移除外层 `backgroundColor / border / borderRadius: 16 / boxShadow`、移除每行公式的 `borderRadius: 12` 胶囊底框、移除底部图例的圆角小框；改用**透明黑板直出 + 极细左导引线 + 非激活行低透明度退隐（`opacity: 0.38`）+ 激活项微光晕**。
  2. **改造 `Layouts.tsx` 的 `CompareDual` 与 `OverviewZoom`**：为 `CompareDual` 增加 `variant?: 'editorial' | 'card'`（默认 `'editorial'`），去掉圆角大白框和阴影，改用期刊级**顶部 3px 语义色细线 + 极细垂直分割线（1px hairline）+ 充足留白**；`EditorialCard.tsx` 同步去圆角阴影，仅保留顶部色标与排版层级。
  3. 更新两个 `Gold Demo` 与 `05_创意美学与动画师指南.md`（再执行 `scripts/build_cloud_bundle.py --all`），立竿见影改变云端 AI 的模仿锚点。

### 方案 B：Medium Upgrade（4–6 天）——“Motion Canvas 编排原语 & 变形组件 Remotion 化”
> 把 Motion Canvas 最精华的 4 个能力翻译为 **100% 纯函数、可随机 Seek 的 Remotion 组件/Hook**。

- **精准修改目标路径**：
  - 新增 `d:\agent\study-video-studio\engine\src\motion\choreography\timelineFlow.ts`（并在 `engine\src\motion\index.ts` 导出）
  - 新增 `d:\agent\study-video-studio\engine\src\motion\camera\CameraRig.tsx`
  - 新增 `d:\agent\study-video-studio\engine\src\motion\physics\springCurve.ts`
  - 新增 `d:\agent\study-video-studio\engine\src\packs\math\FormulaMorph.tsx` 与 `d:\agent\study-video-studio\engine\src\annot\CodeMorph.tsx`
  - 扩展 `d:\agent\study-video-studio\engine\src\stage\elasticTimeline.ts`（支持跨镜 `persistentStage` 连续进度查询）
- **具体改法**：
  1. **无状态编排器 `timelineFlow.ts`**：模仿 `all / chain / sequence` 写法，编写编译期纯计算函数 `buildFlow(specs)`，把宣言式序列（`chain([0.4, stepA], sequence(0.08, items), all([0.5, stepB]))`）自动折算为对应 `[start, end]` 区间，最终仍通过 `sub(u, start, end, easing)` 采样——兼具生成器剧本可读性与 Remotion 确定性。
  2. **数学/公式项级变形 `FormulaMorph.tsx`**：利用 KaTeX `\htmlId{term-x}{...}` 或分块 token 键，在两步公式状态间提取每个 `termId` 的测量包围盒（或预设锚点偏移），用纯函数插值计算位移、缩放与交叉淡入淡出，在 Remotion 中复刻 Motion Canvas `Latex` 的 `{{token}}` 变形。
  3. **摄像机舞台 `CameraRig.tsx`**：在 `SafeFrame` 内部建立可变换世界坐标系，支持按 `u` 或 `cueWindow` 平滑插值 `centerOn(x, y)`、`zoom` 与沿 `motion/path/bezier.ts` 采样曲线的 `followCurve` 推拉运镜，替代静态 `OverviewZoom` 悬浮窗，并支持 **120Hz 预积分离散弹簧表（`springCurve.ts`）**供无状态随机采样。
  4. **代码演进组件 `CodeMorph.tsx`**：引入轻量 Patience Diff（约 80 行纯 TS，直接借鉴 Motion Canvas `diff.ts`）按行/token 匹配位移，配合非高亮行模糊/降透明度，服务计算与算法课程。

### 方案 C：Deep Integration（2–3 周）——“双引擎并行制作轨（Motion Canvas Track）”
> 保留 Remotion 作为常规教学高产主轨，同时为高精数理/算法精讲片开通独立 Motion Canvas 渲染轨。

- **精准修改目标路径**：
  - 新增平行工作区 `d:\agent\study-video-studio\mc-engine\`（基于 `@motion-canvas/core` + `@motion-canvas/2d` + `@motion-canvas/vite-plugin` + `@motion-canvas/ffmpeg`）
  - 新增适配器脚本 `d:\agent\study-video-studio\scripts\export_mc_markers.py`（读取同一套 GPT-SoVITS 生成后的 `timeline.json` `shots` 与 `cues`，输出 Motion Canvas 可读取的 `durations` 元数据，自动绑定 `waitUntil(cueId)`）
  - 新增共享视觉 Token 导出 `d:\agent\study-video-studio\core\tokens\palette.json`（同时被 `engine/src/packs/*/theme.ts` 与 `mc-engine/src/theme.ts` 消费）
- **具体改法**：
  1. 沿用现有 **GPT-SoVITS 配音与时间轴生成管线**，通过 `export_mc_markers.py` 把真实音频时长和词级时间戳映射到 Motion Canvas 的 `Audio` 轨道与 `waitUntil` 标记文件（`.meta`）。
  2. 高动态几何证明、算法逐行推演、复杂拓扑变换剧集交给 `mc-engine` 编写并可通过 `@motion-canvas/ui` 浏览器时间轴微调 `waitUntil` 标签后用 FFmpeg 导出成片，最终与 Remotion 成片共用 `study-vault` 课程入库协议。

---

## 5. 交互式 HTML Mini-Demo 设计规格（Interactive HTML Demo Spec）

本规格供后续 HTML 构建器生成**单文件自包含（SVG + Canvas/CSS + 原生 JS）交互式微演示**，直观体验 Motion Canvas 最具代表性的 **“无框黑板 + 信号联动几何 + 公式项级变形 + 虚拟摄像机推拉”** 质感。

### 5.1 演示主题与视觉配方
- **主题**：「微积分/动力学核心直觉——单信号驱动的曲线切线、面积积分与公式原位变形」（也可一键切换 `Math Dark #0B0E14` / `Psych Editorial #FAF9F6` 两套皮肤，零卡片边框）。
- **视觉基调（默认 Math Dark）**：
  - 画布背景：径向渐变 `#131B2E`（中心）→ `#0B0E14`（边缘），叠加极细 60px 网格线（`rgba(148,163,184,0.06)`），**全程不使用任何圆角矩形边框卡片**。
  - 语义色：主曲线与核心变量青 `#38BDF8`、切线与焦点参数琥珀 `#FBBF24`、积分面积填充半透明青 `rgba(56,189,248,0.16)`、导数误差/变化率珊瑚 `#FB7185`、主文本 `#F1F5F9`、次要标注 `#94A3B8`。

### 5.2 核心场景布局与联动机制（Signal Graph）
整个舞台由**单一连续信号 `x0`（取值 `[0.4, 2.6]`）**与**镜头焦点状态 `stagePhase`（`0..3`）**驱动：
1. **左上方悬浮无框公式区（纯排版，无盒子）**：
   - 随阶段推进，以下 3 个状态中的公共符号（`f(x)`、`=`、`x^2`）执行 **SVG/HTML 绝对坐标平滑飞移（Smooth Term Morph）**，而非闪烁重绘：
     - Phase 0：`f(x) = x^2`
     - Phase 1：`f'(x) = 2x`（`x^2` 缩放淡出，`2` 与 `x` 从原位展开，`'` 浮现）
     - Phase 2：`∫_0^{x_0} x^2 dx = \frac{1}{3} x_0^3`（`x^2` 飞入积分号内，其余符号沿路径展开）
2. **中央无限黑板矢量几何区（SVG + `<g id="camera-world">` 摄像机变换层）**：
   - 光滑三次样条/抛物线路径 $y = x^2$（带 `stroke-dashoffset` 生长动画）。
   - 沿曲线巡航的切点圆球（青色发光滤镜）+ 动态切线（琥珀色，斜率 $2x_0$ 实时随 `x0` 信号重算）+ 动态积分阴影区（随 `x0` 实时伸展的多边形面积）。
   - 实时游标引线与等宽数字读数（`x₀ = 1.60`、`斜率 = 3.20`、`面积 = 1.37`）直接随切点坐标动态跟随，不装入文本框。
3. **虚拟摄像机（Camera Follow & Zoom）**：
   - 在 Phase 1 时，`<g id="camera-world">` 自动平滑放大 `1.55x` 并 `centerOn` 锁定追踪切点局部微元 $(\Delta x, \Delta y)$；Phase 2 时平滑 `reset` 回全局视角展示积分面积全貌。

### 5.3 动效曲线与交互控制规格
- **物理与缓动参数**：
  - 数值与位置推进支持切换 **120Hz 离散 Hooke 弹簧（`stiffness: 180, damping: 18, mass: 1`，对应轻快阻尼微回弹）** 与 **五次急刹曲线 `snapOut: 1 - (1 - t)^5.6`**。
  - 时间事件标记（模拟 `waitUntil`）：底部极简时间轴包含 `00s Intro`、`02s Focus Tangent (waitUntil)`、`05s Integral Morph (waitUntil)` 三个**可拖动锚点**，拖动锚点即实时重排阶段触发时机。
- **用户交互控件（底部悬浮极简控制条）**：
  - `Play / Pause` 播放完整 8 秒协程剧本；
  - `x₀` 实时滑块（手动体验信号驱动：拖动瞬间公式读数、切线斜率、积分面积与切点位置同步重算）；
  - `Theme: Dark 3b1b / Editorial Light` 一键换肤按钮，直观验证“无卡片排版”在暗黑与暖白期刊两种美学下均成立；
  - `Camera: Follow / Overview` 切换开关。
