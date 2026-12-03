# GSAP (`greensock/GSAP`) 动效技术调研与 `study-video-studio` 融合评估报告

> **调研目标**：评估 [greensock/GSAP](https://github.com/greensock/GSAP)（v3.15.1）如何解决当前 `d:\agent\study-video-studio\` 教学视频画面“僵硬、AI 卡片感重”的痛点，并验证其在 **Remotion 4 + React 18 + `elasticTimeline.ts` + GPT-SoVITS 弹性配音 + 纯净云端 `.zip` 工作流** 下的确定性与可落地路径。

---

## 1. Repo Fact Sheet（仓库事实表）

| 维度 | 核实结果（基于 GitHub `greensock/GSAP` master 源码与 `package.json`） |
|---|---|
| **仓库地址** | `https://github.com/greensock/GSAP` |
| **当前版本** | `3.15.1`（`package.json` `"version": "3.15.1"`） |
| **开源/授权协议** | **Standard "No Charge" License**（`https://gsap.com/standard-license`，Webflow 收购后全面免费） |
| **免费与商用状态** | **100% 免费（含商用）**。原付费 Club GSAP 全套插件（`SplitText`、`MorphSVGPlugin`、`DrawSVGPlugin`、`CustomEase`、`CustomBounce`、`CustomWiggle`、`InertiaPlugin`、`ScrollSmoother` 等）现已全部公开在 npm 公共包 `gsap` 与 GitHub `src/` / `dist/` 中，**不再需要私有源或 `.npmrc` Token**。 |
| **授权边界红线** | 非 MIT/Apache；IP 归 Webflow 所有。禁止将 GSAP 用于构建**无代码可视化动画编辑器**以直接竞争 Webflow 的可视化动效能力，也禁止逆向竞品或移除版权声明。**教学视频生成、Web 应用、AI 辅助生成动画代码均完全允许。** |
| **技术栈与打包** | 零运行时依赖（Zero dependencies），原生 JS/ESM（`esm/index.js`）+ UMD（`dist/gsap.js`）+ 完整 TS 声明（`types/index.d.ts`）；`SplitText.ts` 已用 TypeScript 重写；`sideEffects: false` 支持 Tree-Shaking。 |
| **Remotion 官方桥接** | `@remotion/gsap`（npm 最新 `4.0.548`，peerDeps: `gsap >=3.12.0 <4`, `react >=16.8.0`），提供 `useGsapTimeline` Hook。 |

### 已核实的核心模块与插件清单（来自 `src/all.js` 与 `src/`）

- **核心引擎（`src/gsap-core.js` + `src/CSSPlugin.js`）**：
  - `Tween` / `Timeline`（支持 `.seek()`、`.progress()`、`.totalTime()`、绝对/相对/标签位置参数、嵌套时间轴、`.invalidate()`、`gsap.context()`、`gsap.matchMedia()`）。
  - **内置曲线**：`Power0`–`Power4`（`power1`–`power4`）、`Linear`、`Quad`、`Cubic`、`Quart`、`Quint`、`Strong`、`Elastic`（可调振幅与周期）、`Back`（可调过冲 `overshoot`）、`Bounce`、`Sine`、`Expo`、`Circ`、`SteppedEase`。
  - **工具函数**：`distribute()`（网格/中心/边缘分布器）、`interpolate()`、`mapRange()`、`clamp()`、`normalize()`、`snap()`、`wrap()`、`wrapYoyo()`、`pipe()`、`unitize()`、`splitColor()`、`toArray()`、`selector()`。
- **高级曲线与物理插件**：
  - `CustomEase.js`（SVG 路径转高精查找表，标记 `CustomEase.headless = true`，无 DOM 可跑）、`CustomBounce.js`（含弹性压扁 `squash` 联动曲线）、`CustomWiggle.js`、`EasePack.js`（`SlowMo`、`ExpoScaleEase`、`RoughEase`、加权缓动 `.config(ratio)`）。
  - `Physics2DPlugin.js`、`PhysicsPropsPlugin.js`、`InertiaPlugin.js`（速度惯性与回弹）。
- **文字与矢量核心插件（去 AI 味主力）**：
  - `SplitText.ts`（3.13+ 重写版，支持 `type: "chars,words,lines"`、`mask: "lines" | "words" | "chars"`、`Intl.Segmenter` 多语种/Emoji 安全分词、`smartWrap`、`propIndex` CSS 变量、`aria: "auto"`）。
  - `DrawSVGPlugin.js`（支持百分比区间如 `"20% 80%"`、`"50% 50%"` 中心向外绘制、`<path>/<rect>/<circle>/<ellipse>/<line>/<polyline>/<polygon>` 自动算长、`vector-effect="non-scaling-stroke"` CTM 补偿）。
  - `MorphSVGPlugin.js`（自动 `convertToPath`、段数对齐 `equalizeSegmentQuantity`、`shapeIndex` 防扭曲对齐、`type: "rotational"` 旋转弧线形变）。
  - `MotionPathPlugin.js` / `MotionPathHelper.js`、`TextPlugin.js`、`ScrambleTextPlugin.js`。
- **布局与交互插件**：
  - `Flip.js`（First-Last-Invert-Play 状态快照无缝布局过渡）、`ScrollTrigger.js`、`ScrollSmoother.js`、`ScrollToPlugin.js`、`Observer.js`、`Draggable.js`、`GSDevTools.js`。

---

## 2. Standout Anti-AI-Slop Motion Craft Gems（反“AI 塑料感”动效精髓）

对照我们当前的代码库（`engine/src/motion/curves.ts`、`engine/src/lib/anim.ts`、`engine/src/packs/math/FormulaBlock.tsx`、`engine/src/packs/psych/EditorialCard.tsx`），AI 视频之所以显得“廉价卡片风”，核心原因有四点：**统一使用 `easeOutCubic` + `translateY(14px)` 整体淡入、元素依次机械排队、文字整块出现、线条只会从 `0 -> 1` 单调拉出**。GSAP 源码中至少有五项工艺可以直接破局：

1. **无起跳微颤的 `Expo` 混合曲线 & `CustomEase` 贝塞尔查找表**
   - **源码发现**：在 `src/gsap-core.js` 第 1079 行，GSAP 的 `Expo` 并非直接用 `2^(10*(p-1))`（因为它在 `p=0` 时为 `0.0009765` 会产生微妙跳变），而是使用了混合公式：
     `(2 ** (10 * (p - 1))) * p + p**6 * (1 - p)`，保证起点零误差、中段高速抽帧感、终点如丝绸收刹。
   - **高级质感配方**：
     - **期刊/数学滑入**：用 `expo.out` 或 `CustomEase.create("editorial", "M0,0 C0.16,1 0.3,1 1,1")`（极快起步 + 长尾微滑行），替代 `FormulaBlock.tsx` 与 `EditorialCard.tsx` 里千篇一律的 `easeOutCubic`。
     - **克制落位**：`back.out(1.15)`（注意不是夸张的 `1.7` 弹簧，而是 `1.1–1.25` 的轻微过冲回落），类似 `curves.ts` 的 `easeMechLock`（1.035 -> 0.994 -> 1.0），但数学上更平滑连续（C2 连续）。
     - **加权缓动（`EasePack.js`）**：如 `"power2.inOut(0.7)"` 把能量偏向入或出，避免对称机械感。

2. **原生 `SplitText` 遮罩裁切揭示（`mask: "lines" | "words"`）**
   - **源码发现**：`src/SplitText.ts`（第 457–464 行）内置了 `mask` 选项：它会自动克隆行/词包裹层并设置 `overflow: "clip"` 与 `verticalAlign: "top"`。
   - **为什么去 AI 味**：普通 AI 动画让整段标题 `opacity: 0->1, y: 14->0`，像 PPT 飞入；**Masked SplitText** 让每行文字从自身底部的不可见水平切线中“无淡入或微淡入”地切出（`yPercent: 105 -> 0`，`stagger: 0.06`），瞬间具备电影片头与 Apple/Vox 编辑部的呼吸感。配合 `propIndex: true`，还会写入 `--line`、`--word` CSS 变量，方便做阶梯透明度或字距微调。

3. **时间轴负偏移重叠（Position Parameter `"-=0.35"` / `"<0.12"`）**
   - **源码发现**：`src/gsap-core.js` `_parsePosition`（第 390 行）支持相对于上一个动画结尾（`"-=0.35"`）或上一个动画起点（`"<0.12"`）精准叠插。
   - **节奏法则**：AI 代码常写成 `0.0->0.4` 标题、`0.4->0.8` 图形、`0.8->1.2` 标注，中间产生“死点”。GSAP 编导哲学是**在前一个动作减速收尾的 40%–60% 处切入下一个动作**（等价于我们 `curves.ts` 的 `cascade()`，但以相对偏移声明，改一处时长全链自动跟随，无需手算 `[0.18, 0.52]` 区间）。

4. **`DrawSVGPlugin` 双向与流光窗口 + `MorphSVGPlugin` 旋转形变**
   - **DrawSVG 进阶用法**：不仅支持 `"0% 100%"`（对比当前 `engine/src/motion/path/DrawPath.tsx` 仅支持 `pathLength={1}` 从 0 单向拉到 1），还支持：
     - **中心向两端展开**：`fromTo(el, { drawSVG: "50% 50%" }, { drawSVG: "0% 100%" })` —— 非常适合数学坐标轴、期刊分割线、神经元对称树突绘制。
     - **游走脉冲高光**：`fromTo(el, { drawSVG: "0% 18%" }, { drawSVG: "82% 100%" })` —— 在 `BrainSchematic.tsx` 脑区通路或 `CoordinatePlane.tsx` 切线高亮上形成真正有速度曲线的神经冲动光束。
     - **非等比缩放描边修正**：通过 `getScreenCTM()` 修正 `vector-effect="non-scaling-stroke"` 下的长度失真。
   - **MorphSVG 旋转插值（`type: "rotational"`）**：在 `src/MorphSVGPlugin.js` 中，默认 `linear` 易导致几何图形形变时中心塌陷成一条直线；切换 `type: "rotational"` 后，锚点与控制柄按极坐标角度+半径插值，实现有机、流体般的轮廓演化（如生化酶构象变化、高斯分布演化为 Student-t 分布）。

5. **`distribute()` 高级交错矩阵与 `Flip` 状态桥接**
   - `gsap-core.js` `distribute()`（第 452 行）原生支持 `from: "center" | "edges" | "end" | [0.5, 0.5]` 与 `ease: "power2.inOut"` 对 `stagger` 进行非线性时间分配——比如矩阵格子 `MatrixGrid.tsx` 从对角线或中心向外扩散，首尾紧凑、中段加速，完全摆脱线性骨牌感。
   - `Flip.getState()` + `Flip.from()` 允许元素在两个语义布局间直接通过 GPU `transform` 无缝飞跃（例如公式从顶部总览缩略条平滑放大停靠到舞台中央，取代硬切镜头）。

---

## 3. Integration Assessment for `study-video-studio`（集成适配评估）

### 兼容性定性：**Bridgeable（可桥接确定性运行）+ Pure Math Port（纯数学曲线直译）**

#### 关键架构碰撞与解决原理：`seek(frame / fps)` vs `elasticTimeline.ts` 的弹性节拍
- **GSAP 原生确定性**：在 `src/gsap-core.js` 中，创建 `const tl = gsap.timeline({ paused: true })` 后，调用 `tl.seek(t, true)` 或 `tl.progress(u, true)`（第二个参数 `suppressEvents = true`）会**完全绕过 `requestAnimationFrame` ticker**，直接纯计算当前时间游标处的插值并写入目标属性。官方 `@remotion/gsap`（`useGsapTimeline`）即封装了此机制。
- **与 `elasticTimeline.ts` 的特殊契合点**：
  我们的 `useElasticTimeline()` 在本地 GPT-SoVITS 配音后可能会改变每个镜头的 `beats`（见 `elasticTimeline.ts` 注释：*“换真声改 beats 零代码自适应”*）。如果直接用 `tl.seek(frame / fps)` 按固定秒数走，配音拉长时动画会提前播完！
  **正确桥接范式**：让每个镜头内的 GSAP Timeline **以总时长 `duration = 1`（或任意基准）构建为归一化进度容器**，每一帧由 `useElasticTimeline` 算出的镜内有效动作进度 `u ∈ [0, 1]` 驱动：
  ```ts
  tl.progress(u, true); // 100% 确定性 + 100% 兼容 GSV 换声后的弹性 beats！
  ```

### 对各模块与视觉包的映射价值

| 目标模块 | 当前现状（已查源码） | GSAP 可赋能点 |
|---|---|---|
| **`engine/src/motion/curves.ts` & `types.ts`** | 仅有 10 种缓动（5 基础 + `snapOut` / `mechLock` / `whip` / `anticipateSnap` / `pulseBell`） | 补齐 GSAP 级 `expoOut`（零跳变混合公式）、`backOutSoft(1.18)`、`editorialOut`（CustomEase 三次贝塞尔表），并支持直接导出 `CustomEase.headless` 纯函数。 |
| **`engine/src/motion/choreography/StaggerGroup.tsx`** | 仅支持等距线性 `step` 与 `reverse` 开关 | 引入 `distribute` 同款“中心/边缘扩散 + 交错时间再缓动（eased stagger）”算法，让多元素入场呈现波浪加速感。 |
| **`engine/src/motion/path/DrawPath.tsx`** | 仅支持 `pathLength={1}` 从 `0 -> drawn` 单向绘制 | 支持 `[startRatio, endRatio]` 双端区间（中心向外 `"50% 50%" -> "0% 100%"`、游走脉冲 `"0% 20%" -> "80% 100%"`）。 |
| **`math` 暗黑 3b1b 包**（`FormulaBlock.tsx`, `CoordinatePlane.tsx`, `PhasePortrait.tsx`, `DistributionPlot.tsx`） | 公式包在圆角半透明卡片里，按 `easeOutCubic` + `translateY(12px)` 整行浮现 | 用 Masked SplitText 风格无框标题/推导步骤、用 `MorphSVG` 做高斯→t 分布/矢量网格形变、用 DrawSVG 游走光束做相轨迹脉冲。 |
| **`psych` 暖白期刊包**（`EditorialCard.tsx`, `EditorialStage.tsx`, `BrainSchematic.tsx`） | `EditorialCard` 白底圆角阴影卡整体 `translateY(14px)` 渐入；`BrainSchematic` 通路靠静态虚线/单向绘制 | 刊头与论点采用“报刊铅字裁切浮现（overflow: clip）”、脑区通路采用 DrawSVG 脉冲窗口 + `expo.out` 收敛，弱化卡片边框存在感。 |
| **`bio` 奶油包豪斯包**（`BauhausStage.tsx` + `motion/`） | 已有 21 个强物理动词组件，但部分复合图形缺少连续形变 | `MorphSVGPlugin`（`type: "rotational"`）最适合蛋白构象切换/细胞膜出芽；`Flip` 适合局部放大到全屏细节的镜头调度。 |
| **`layouts/Layouts.tsx` & 云端 `.zip`（`build_cloud_bundle.py`）** | `StageHeader` 静态渲染；云端打包器会把 `engine/src/motion` 与 `layouts` 完整打入单科 `.zip` | 只要把 GSAP 能力封装为**纯 React Props 声明式组件**（传入 `progress={u}`），云端 AI 写 `Episode.tsx` 时完全无感且极易对齐！ |

### 四维评分（1–5 分）

| 评估维度 | 评分 | 理由 |
|---|---|---|
| **Visual Impact（视觉上限提升）** | **5 / 5** | Masked SplitText + `expo.out`/CustomEase + DrawSVG 双向脉冲 + MorphSVG 旋转形变是 HyperFrames 等顶级商业片的核心底座，直接消除 PPT 卡片僵硬感。 |
| **Integration Effort（集成改造成本）** | **3.5 / 5** | 纯曲线/交错/DrawSVG 区间移植只需半天；若引入全套 GSAP DOM 插件（`SplitText`、`Flip`），需处理 React 18 Ref 隔离与 `@remotion/gsap` 生命周期。 |
| **Remotion Fit（Remotion 确定性契合度）** | **4 / 5** | `timeline({ paused: true })` + `.progress(u, true)` 数学上完全确定；但若误用 `autoSplit`、随机 stagger、回调或 React/GSAP 样式冲突会立刻踩坑。 |
| **Cloud-AI Friendliness（云端 `.zip` 友好度）** | **3.5 / 5** | 若直接让云端 AI 在 `Episode.tsx` 写原生 `useEffect + gsap.timeline` 容易写错销毁与跳帧；**但若由本地引擎封装为声明式组件（接收 `progress={u}`），友好度可达 5 / 5**。 |

### 诚实的工程陷阱（Pitfalls）

1. **DOM 副作用与 React 18 协调冲突（致命坑）**：
   `SplitText` 会直接改写 `element.innerHTML` 插入 `<div class="...-mask">`，`Flip` 会直接改写内联 `transform`。如果 React 在每一帧因 state/props 变化而重新渲染这些 DOM 子节点，会出现字符闪烁或节点丢失。**解法**：将 GSAP 作用目标隔离在只读 `ref` 节点内（文本内容由 `useMemo` / 静态字符串稳定持有，React 不再去修改其 `style` 中被 GSAP 接管的属性），并在清理函数中执行 `ctx.revert()`。
2. **Remotion 并发渲染与跳帧非确定性**：
   `npx remotion render` 会跨多进程并发、乱序渲染任意帧（如先渲第 120 帧再渲第 3 帧）。
   - **禁止**在 GSAP timeline 上挂任何改写外部状态的 `onStart` / `onUpdate` / `onComplete` / `.call()`；
   - **禁止** `stagger: { from: "random" }` 或未加种子的 `"random(-20, 20)"` 字符串；
   - **必须**在全局或每个 tween 设置 `lazy: false`（否则 GSAP 默认 `lazy: true` 可能延迟到下一 tick 才写首帧样式），且 `.progress(u, true)` 必须传 `suppressEvents = true`；
   - **慎用** `.from()` 的 `immediateRender` 在多镜头切换时的状态残留——建议优先使用 `.fromTo()` 明确写死起止状态。
3. **`SplitText` 字体加载与 `autoSplit` 竞态**：
   `SplitText.ts` 的 `autoSplit: true` 会在 `document.fonts` 触发 `loadingdone` 或 `ResizeObserver` 时异步重新分行。在无头 Chrome 多并发渲染时，如果某worker字体尚未加载完就测量行盒，会导致同一视频不同片段断行不一致。**解法**：在 Remotion 入口通过 `@remotion/fonts` 或 `delayRender()` 确保 `"Noto Sans SC"` 等字体 100% 就绪后再构建 `SplitText`，且关闭运行期 `autoSplit` 防抖重排。
4. **KaTeX DOM 结构不兼容 `SplitText`**：
   KaTeX 生成的嵌套 `<span>`（分数线、上下标、根号）**绝对不能**直接丢给 `SplitText`，否则会把数学公式结构拆碎。公式内部按项揭示应继续使用 KaTeX `\htmlClass` / SVG 路径或整块 `MaskReveal` 擦除，而 `SplitText` 专门用于中文/英文标题、副标题与期刊导语。
5. **Cloud Bundle 体积与依赖同步**：
   `engine/package.json` 目前极其轻量（仅有 `katex`, `react`, `react-dom`, `remotion`）。引入 `gsap`（及可选 `@remotion/gsap`）后，需确保云端环境执行 `npm install` 时能拉到公共 npm 源，或在 `scripts/build_cloud_bundle.py` 的文档中明确约束云端 AI 只能调用封装好的声明式 Motion 组件，不要手写裸 GSAP。

---

## 4. 3 Concrete Adoption Proposals（三阶段落地提案）

### Proposal 1 · Quick Win：纯数学移植 GSAP 曲线、非对称交错与双向 DrawSVG 窗口（零新增外部依赖）

- **改动范围与精确路径**：
  - `d:\agent\study-video-studio\engine\src\motion\types.ts`（扩展 `MotionEasing` 联合类型）
  - `d:\agent\study-video-studio\engine\src\motion\curves.ts`（新增 GSAP 级纯数学曲线：`easeExpoOut`、`easeBackOutSoft`、`easeEditorialCubic`、`easePower4Out`，均保证 `f(0)=0, f(1)=1` 且零跳变）
  - `d:\agent\study-video-studio\engine\src\motion\choreography\StaggerGroup.tsx`（新增 `from?: 'start' | 'end' | 'center' | 'edges'` 与 `staggerEase?: MotionEasing`，复刻 GSAP `distribute()` 的非线性分布节奏）
  - `d:\agent\study-video-studio\engine\src\motion\path\DrawPath.tsx`（新增 `windowMode?: 'grow' | 'centerOut' | 'pulse'`，用 `strokeDasharray` + `strokeDashoffset` 实现 `"50% 50% -> 0% 100%"` 中心向外与 `"0% 20% -> 80% 100%"` 游走脉冲）
  - `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx` & `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx`（将硬编码的 `easeOutCubic` 升级为 `easeEditorialCubic` / `easeExpoOut`，并支持 `mask` 裁切式入场替代整卡漂浮）
- **预期效果**：零风险、零新 npm 依赖、100% 兼容 `useElasticTimeline` 与云端 `.zip`，半天即可把全站生硬的 `easeOutCubic` 替换为有呼吸余韵的电影级减速与脉冲线条。

### Proposal 2 · Medium Upgrade：引入 `gsap` 引擎构建声明式 `SplitMaskText` 与重叠编排器

- **改动范围与精确路径**：
  - `d:\agent\study-video-studio\engine\package.json`（引入 `"gsap": "^3.15.1"`，及可选 `"@remotion/gsap": "^4.0.548"`）
  - `d:\agent\study-video-studio\engine\src\stage\useNormalizedGsap.ts`（新建：基于 `gsap.timeline({ paused: true })` + `gsap.context()` + `tl.progress(u, true)` 的轻量 Hook，专为 `useElasticTimeline` 的归一化进度 `u` 服务，强制 `lazy: false` 与 `suppressEvents: true`）
  - `d:\agent\study-video-studio\engine\src\motion\reveal\SplitMaskText.tsx`（新建：封装 `SplitText` + `mask: "lines" | "words"` + `progress={u}`，支持中英文 `Intl.Segmenter` 安全分词与自定义 `CustomEase`）
  - `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx`（在 `StageHeader` 中接入可选 `revealProgress?: number`，让 `eyebrow` 横杠先用 `DrawPath` 抽出、紧接着 `"-=0.35"` 重叠触发 `title` 与 `subtitle` 的遮罩裁切滑出）
  - `d:\agent\study-video-studio\engine\src\packs\psych\BrainSchematic.tsx` & `d:\agent\study-video-studio\engine\src\packs\math\CoordinatePlane.tsx`（接入 `CustomEase` 与脉冲光束，强化“无卡片边框、纯黑板/期刊纸面流动感”）
- **预期效果**：云端 AI 无需写任何命令式 GSAP 代码，只需给 `<StageHeader revealProgress={sub(u, 0, 0.35)} />` 或 `<SplitMaskText progress={u} />` 传参，即可获得顶级广告片/HyperFrames 级的文字裁切与跨元素重叠节奏。

### Proposal 3 · Deep Integration：`MorphSVGPlugin` 有机形变 + `Flip` 无缝跨镜态转场

- **改动范围与精确路径**：
  - `d:\agent\study-video-studio\engine\src\motion\transform\MorphPath.tsx`（新建：封装 `MorphSVGPlugin` 的 `equalizeSegmentQuantity` 与 `type: "rotational"`，接收 `fromD`, `toD`, `progress={u}`, `shapeIndex`，内部用离屏/隐藏 `<path>` 构建单帧确定性 `morphSVG` 插值，用于生化包分子构象变形、数学包高斯→t分布曲线演化）
  - `d:\agent\study-video-studio\engine\src\motion\choreography\FlipStageTransition.tsx`（新建：封装 `Flip.getState` + `Flip.from` + 归一化 `tl.progress(u, true)`，用于 `Layouts.tsx` 中“概念公式/图表从总览态平滑缩放移位到主舞台聚焦态”，彻底取代生硬的镜头切换）
  - `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` & `d:\agent\study-video-studio\engine\src\episodes\Psych-Demo-E01\Episode.tsx`（更新标杆样板集，示范无卡片化、公式/图表在镜头间连续 Morph + Flip 承接）
  - `d:\agent\study-video-studio\packs\math\docs\组件与版式速查.md` & `d:\agent\study-video-studio\packs\psych\docs\组件与版式速查.md`（同步新组件 API 给云端 AI）
- **预期效果**：打通“静态卡片拼贴”到“连续视觉叙事（Visual Continuity）”的最后一公里，让数学/认知/生化三科在视觉连续性上逼近 3b1b 与顶级科研科普大片。

---

## 5. Interactive HTML Demo Spec（交互式 HTML 迷你 Demo 规格说明）

为了直观验证并演示 GSAP 工艺对当前“AI 卡片僵硬感”的改造效果，建议 HTML 构建器按以下自包含规格实现单文件交互 Demo（可直接通过 JSDelivr CDN 加载 `gsap@3.15.1`、`CustomEase`、`SplitText`、`DrawSVGPlugin`、`MorphSVGPlugin`，或纯 Canvas/SVG 复现同款数学曲线）：

### Demo 主题：《从卡片僵化到 GSAP 丝滑运动学》双模式交互对比舞台
- **页面结构与视觉基调**：
  - 顶部极简控制栏（无臃肿仪表盘）：
    1. **主题切换（对应本工作室 3 大包）**：`Math Dark 3b1b (#0B0E14)` / `Psych Editorial (#FAF9F6)` / `Bio Bauhaus (#F1E9DA)`，实时切换背景、字体与语义强调色（`#38BDF8` / `#1E3A5F` / `#1E4FA3`）。
    2. **算法对比开关**：`[Legacy: AI Card + easeOutCubic]` vs `[GSAP Craft: Masked SplitText + DrawSVG + CustomEase]`，同台直观对比差异！
    3. **Remotion 帧率模拟滑块（`0% -> 100%`，模拟 `timeline.progress(u)`）+ Play/Replay 按钮**：拖动滑块即可实时 `tl.progress(u, true)` 逐帧检验零抖动确定性。
- **核心画布动效编排（总时长归一化 `1.8s` / `u ∈ [0, 1]`，零卡片边框）**：
  1. **`0.00 -> 0.35`（`DrawSVG` 中心向外基准线）**：舞台中央无边框，一条细轴线（`1.5px`）用 `drawSVG: "50% 50%" -> "0% 100%"` 配合 `expo.out` 瞬间向左右舒展拉开，锚定视觉地平线。
  2. **`0.12 -> 0.55`（重叠 `"-=0.45"` · `SplitText` 遮罩裁切）**：主标题与副标题应用 `SplitText.create(..., { type: "lines,words", mask: "lines" })`，每行从 `overflow: clip` 的基准线下方 `yPercent: 108 -> 0` 切出，`stagger: { each: 0.055, ease: "power2.out" }`，搭配 `CustomEase("M0,0 C0.16,1 0.3,1 1,1")`。
  3. **`0.30 -> 0.78`（重叠 `"-=0.35"` · `MorphSVG` 旋转形变 + `DrawSVG` 脉冲）**：左侧一颗圆形初始状态几何体通过 `MorphSVGPlugin`（`type: "rotational"`）与 `back.out(1.2)` 柔和演化为双峰波浪/神经信号通路轮廓；同时两条连接导线上跑过一道 `drawSVG: "0% 18%" -> "82% 100%"` 的游走高光脉冲。
  4. **`0.52 -> 0.95`（`distribute` 中心扩散交错）**：底部 5 个概念刻度标签（纯排印无白底框）使用 `stagger: { amount: 0.25, from: "center", ease: "power2.inOut" }` 配合微缩放 `0.94 -> 1.0` 稳稳落位。
- **验证重点**：拖动进度滑块来回 Scrub（倒放、跳帧、定点停驻），画面线条、文字遮罩、形变轮廓与脉冲光束必须保持 **100% 位置一致、无残留闪烁**，直观印证 GSAP 适配 Remotion 确定性渲染的可行性。
