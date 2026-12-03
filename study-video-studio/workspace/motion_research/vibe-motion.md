# `vibe-motion/skills` 深度调研与 Study Video Studio 集成评估报告

> **调研目标**：评估 GitHub 仓库 `https://github.com/vibe-motion/skills`（含其关联组织仓库 `vibe-motion/sound`）在去“AI 卡片味”、高工艺动效编排、光影质感与音效联动方面的可复用资产与工程模式，服务于 `d:\agent\study-video-studio\`（Remotion `^4.0.220` + React `18.3.1` + KaTeX + `elasticTimeline.ts` + 本地 `gsv-tts` 48kHz 混音 + 三科轻量云端 `.zip` 体系）。

---

## 1. Repo Fact Sheet（仓库事实清单）

| 维度 | 实测核验事实 |
|---|---|
| **主仓库 URL** | `https://github.com/vibe-motion/skills`（默认分支 `main`，GitHub Stars：`2,233`） |
| **维护状态** | **已停止维护（Archived/Unmaintained Banner）**：`README.md` 与 `README.en.md` 顶部均标注 `[!IMPORTANT] This project is no longer maintained. Please visit motionface.cc.` |
| **开源许可证** | 仓库根目录**未配置 LICENSE 文件**（GitHub API `license: null`）。部分子目录自带上游声明：`printed-curtain-render` 内置引擎改编自 Jason Labbe 的 *Dynamic ropes 2*（**CC BY-SA 4.0**）；`3d-chladni-render/assets/3d-chladni-cosmic.gif` 标注为 **CC BY-NC 4.0**；兄弟仓库 `vibe-motion/remotion-starter` 与 `remotion-code-motion-explainer` 为 MIT，`3D-Chladni` 为 Apache-2.0。**直接搬运源码前需注意主仓库无明确 LICENSE 的合规风险。** |
| **技术栈谱系** | 非单一工程，而是多工具链混合的 Agent Skill 集合：<br>1. **Remotion + React**：`remotion-candlestick`（标明 Remotion `4.0.438` + React 19 + TailwindCSS v4 + Canvas）、`remotion-3d-ticker`、`remotion-vinyl-player`、`fisheye-motion`（WebGL shader + Remotion）、`wechat-2d-render`、`ruler-progress-render`、`procedural-fish-render`、`claude-typer`（远程调用 `laosunwendao.com` 的 `@remotion/cli@4.0.440` ProRes 4444 渲染）<br>2. **HTML / SVG / GSAP / CSS Keyframes**：`light-spotlight-render`（Python 模板注入 + GSAP `3.12.2` CDN + SVG `<mask>`/`<filter>`）、`pixel2motion`（Python/Playwright QA 工具链 + 纯 JS DOM/CSS Keyframes）<br>3. **Three.js / WebGL / Puppeteer / Electron**：`threejs-earth-render`（Three.js + Puppeteer 逐帧截图 + ffmpeg）、`perspective-illusion`（Three.js `0.170.0` + Playwright `1.60.0` 4-pass shader）、`3d-chladni-render`（Electron 确定性导出 `nolangz/3D-Chladni`）<br>4. **GPU Shader / Physics**：`colorize`（Python + `moderngl` OpenGL 3.3 + `numpy` + `ffmpeg`）、`printed-curtain-render`（`p5.min.js` Verlet 绳帘物理） |
| **17 个实存 Skill 目录清单** | `3d-chladni-render`、`brand-launch-video-star`、`claude-typer`、`colorize`、`disney-animation-rule-skill`、`fisheye-motion`、`light-spotlight-render`、`perspective-illusion`、`pixel2motion`、`printed-curtain-render`、`procedural-fish-render`、`remotion-3d-ticker`、`remotion-candlestick`、`remotion-vinyl-player`、`ruler-progress-render`、`threejs-earth-render`、`wechat-2d-render` |
| **SFX / 音频资产核查** | **`vibe-motion/skills` 本仓内不包含独立 SFX 音效文件或专门的 SFX Skill**（仅在 3 处有音频相关机制：`3d-chladni-render` 支持 `--audio` 逐帧分析音频驱动粒子、`colorize` 保留视频/Live Photo 原声、`remotion-vinyl-player` 为纯视觉 UI）。**真正的 SFX Skill 位于同组织兄弟仓库 `https://github.com/vibe-motion/sound`**（含 `SKILL.md` 与 `scripts/sfx.py`、`scripts/clash_freesound.py`，用于从 Freesound 按 `--license cc0`/`by` 检索并下载试听 MP3，并用 FFmpeg 检查时长与尾音能量）。 |

---

## 2. Standout Anti-AI-Slop Aesthetics & Motion/SFX Gems（反“AI 味”美学与动效/音效精华）

针对 `study-video-studio` 当前痛点——**组件偏“AI 卡片盒套壳感”**（如 `Layouts.tsx` 中的 `CompareDual`、`OverviewZoom` 与 `EditorialCard.tsx` / `FormulaBlock.tsx` 均带 `borderRadius: 12–16` + 边框 + `boxShadow`），`vibe-motion/skills` 提供了 6 组经过实测验证的反 AI 味技法：

### 2.1 无框光影直出：聚光灯 SVG 遮罩 + 垂直方向辉光（`light-spotlight-render`）
* **文件实证**：`light-spotlight-render/assets/light_spotlight_template.html`、`scripts/render_light_spotlight.py`
* **核心技法**：完全放弃卡片容器，将两份完全重合的 `<text>` 叠放在透明/纯色舞台上：
  * 底层暗字（默认 `#454545`）作为“未照亮底稿”；
  * 顶层亮字（`#F5F5F5`）包裹在 `<g mask="url(#lightMask)">` 内，并同时渲染一层**仅垂直模糊的发光层** `<feGaussianBlur stdDeviation="0 19">` + `<feFlood flood-opacity="0.5">` + `<feComposite operator="in">` + `<feMerge>`。
  * 灯罩锥形 `<path id="lamp">` 挂载在 `<g id="lampGroup">` 中，绕上方虚顶点 `svgOrigin: "400 130"` 做 `-26° ↔ +26°` 往复摆动（`power1.inOut`，周期 `2.0s`），并用 `translate(400 267) scale(lamp_scale) translate(-400 -267)` 保证光锥从灯尖而非摇摆轴心缩放。
* **为什么能去 AI 味**：在暗黑 3b1b 黑板（`#0B0E14`）上用“局部光锥扫过”代替“圆角半透明背景框”，瞬间建立物理舞台纵深。

### 2.2 迪士尼 12 原则的纯确定性工程化（`disney-animation-rule-skill`）
* **文件实证**：`disney-animation-rule-skill/SKILL.md`、`references/implementation-patterns.md`、`references/twelve-principles.md`、`references/clawd-jump-case-study.md`
* **核心技法**：
  1. **语义相位表（Semantic Timeline）替代单条缓动**：显式拆分动作相位，例如 `{ anticipation: 0.16, commit: 0.07, travel: 0.42, impact: 0.08, settle: 0.18 }`，确保准备与落地不对称。
  2. **中心差分运动派生信号（Motion-Derived Signals）**：在无状态帧渲染器中，通过采样 `before = getPrimaryAt(t - dt)` 与 `after = getPrimaryAt(t + dt)` 算出速度 `(vx, vy)`、速率 `speed` 与切线方向 `atan2(vy, vx)`，再由 `speed` 驱动行进方向拉伸、正交压缩与拖影长度。
  3. **无状态滞后（Follow-Through Without State）**：从属部件不维护帧间物理状态，直接采样 `getPrimaryAt(time - delay)` 实现错峰跟随，或用闭式阻尼振荡实现落地回弹。
  4. **接触锚点锁定（Contact-Aware Deformation）**：任何缩放/挤压形变必须围绕支撑/接触支点计算偏移，防止元素在页面上“悬浮萎缩”。
* **与我们 `curves.ts` 的共振**：`engine/src/motion/curves.ts` 已有 `easeSnapOut`、`easeMechLock`、`easeAnticipateSnap`、`cascade()`，但缺少**基于导数/速度派生的动态形变**与**语义相位比率模板**。

### 2.3 路径描边抗瑕疵与黄金分割时序（`pixel2motion`）
* **文件实证**：`pixel2motion/SKILL.md`、`references/reveal-patterns.md`、`references/motion-personality.md`
* **核心技法**：
  1. **黄金分割节奏 `20% : 50% : 30%`（预备 : 主动作 : 余韵）**：例如 `1500ms` 揭示拆为 `300ms` 预备 + `750ms` 主动作 + `450ms` 稳定；多部件错峰取单部件时长的 `10–20%`（总跨度封顶 ~`700ms`），严禁所有元素同帧启停（“#1 机械动效错误”）。
  2. **描边掩码零瑕疵表（Dash Math）**：使用 `pathLength="1"` 时，`round` 线帽配合 `stroke-dasharray: 1` + `offset: 1` 会在 `t=0` 漏出一个圆点，`offset: 1.05` 会漏出尾部 `[0.95, 1]`；**`butt` 线帽 + `stroke-dasharray: 1 1` + `offset: 1 → 0`** 才能做到 `t=0` 零漏墨且笔尖位置与可见末端完全重合（`0px` 偏差）。
  3. **自相交路径“分段遮罩 + 笔尖闪光”**：遇到 `∞` 或交错箭头/神经通路时，在交叉点前 ~`40px` 切分填充段、重叠 `4px` 防抗锯齿缝隙，用 De Casteljau 细分曲线保持切分处速率连续（实测 `1.49 → 1.45 px/ms`），并在“后笔压入旧墨底”的 `10–25ms` 死窗期叠加一个沿完整中心线行进的径向柔光点（`tip glint`）。
  4. **品牌人格→参数矩阵**：`Calm / Caring（教育/学术）` 推荐 `overshoot: 1.0`、`squash: 0.04`、`cubic-bezier(0.4, 0, 0.6, 1)`；`Trustworthy / Professional` 推荐 `overshoot: 1.0`、`squash: 0`、`cubic-bezier(0, 0, 0.2, 1)`；`Energetic / Bold` 推荐 `overshoot: 1.12`、`squash: 0.25`、`cubic-bezier(0.16, 1, 0.3, 1)`。

### 2.4 高密度 Canvas 图表与物理质感细节（`remotion-candlestick` / `remotion-vinyl-player` / `remotion-3d-ticker`）
* **HiDPI Canvas 逐帧图表（`remotion-candlestick/SKILL.md`）**：
  * 使用 `<canvas>` 替代数百个 SVG `<rect>`/`<line>` DOM 节点，乘以 `dpr = window.devicePixelRatio || 1` 并 `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`。
  * **空心阳线 vs 实心阴线**：`upFill: "rgba(230,103,103,0.15)"` + `upBorder: "#e66767"`，比纯实心色块更像专业终端；每根柱/蜡烛设置 `22` 帧从最低点向上生长（`easeOutCubic(candleAge / 22)`），时间轴采用 **“前 3% 快速立基线 → 中间 90% 匀速推进 → 结尾略减速”**。
* **微质感代替厚边框（`remotion-vinyl-player/assets/VinylPlayer.tsx`）**：
  * 唱片沟槽用纯 CSS `repeating-radial-gradient(#111, #111 2px, #1a1a1a 3px, #1a1a1a 4px)` 生成，无须位图；
  * 跑马灯边缘用 `WebkitMaskImage: "linear-gradient(to right, transparent, black 5%, black 95%, transparent)"` 羽化裁切，比硬边界 `overflow: hidden` 高级得多；
  * 容器边缘仅用 `inset 0 1px 1px rgba(255,255,255,0.05)` 极细顶高光代替 1.5px 边框。
* **3D 纵深瀑布流（`remotion-3d-ticker/assets/VerticalTicker.tsx`）**：
  * `[...items, ...items]` 数组翻倍 + `0% ↔ -50%` 循环实现零跳变无缝滚动；
  * 外层 `perspective(1000px) rotateX(20deg) scale(1.2)` + 上下 `200px` 背景渐变遮罩，直接把平铺内容拉出舞台纵深。

### 2.5 光学后处理与品牌短片反套路准则（`fisheye-motion` / `colorize` / `brand-launch-video-star`）
* **荧光笔高亮混合模式（`fisheye-motion/SKILL.md`）**：推镜聚焦到关键文字时滑入矩形高亮块，**浅底深字用 `mix-blend-mode: multiply`（真实荧光笔渗透纸面感），深底白字用 `mix-blend-mode: screen`**——比半透明纯色矩形高级且不遮挡文字对比度。
* **黑白到彩色的丁达尔旋焦扫描（`colorize/SKILL.md`）**：左向右色彩扫入（`front_speed: 0.63`, `edge: 0.24`）叠加水平动感模糊衰减 + 中心向外回正的径向柔光（`bloom: 0.54`, `rays: 0.29`）。
* **反假大空准则（`brand-launch-video-star/SKILL.md` & `motion-quality.md`）**：
  * 明确禁止：**“Avoid fake HUDs, arbitrary glass cards, decorative text walls, unverified metrics, and identical easing everywhere.”**
  * 镜头衔接使用 **6–12 帧动作重叠（overlap）**：“前镜拥有速度，后镜拥有落点（One shot owns velocity; the next owns the destination）”；主动作后延迟 **2–6 帧**再触发次级图层；整片维护 **2–5 个有语义的颜色状态机**，并让一个视觉信物（如光标→轨迹→坐标轴→高亮条）跨镜头连续变形。

### 2.6 SFX 与视听协同（`vibe-motion/sound` + `3d-chladni-render` + 本仓 `sync_audio_and_mix.py`）
* `vibe-motion/sound` 的核心思路是**动作语义→精确音效检索+FFmpeg 尾音能量质检**：例如 `card entrance` → `soft whoosh (~0.3s)`、`switch` → `soft non-harsh click`、`editorial transition` → `paper slide`、`impact` → `muted collision`。
* 对照 `d:\agent\study-video-studio\engine\scripts\sync_audio_and_mix.py`（L125–178）：我们已有纯离线 48kHz PCM 合成器（支持 `DUPLICATE`、`TRANSFER`、`CHIME`、`MUTE`、`FLOW`、`SNAP`/`SPLIT`），**完全不依赖外网 Freesound**，但目前波形偏简单正弦/线性扫频；可借鉴 `vibe-motion/sound` 的动作语义分类，在 `sync_audio_and_mix.py` 中补充 `WHOOSH`（带通滤波粉噪包络）、`PAPER_SLIDE`（短促摩擦噪+低通）、`SPOTLIGHT_HUM`（极轻暖嗡+空气感起音）等纯确定性数学合成音效，做到零版权风险且兼容云端/本地工作流。

---

## 3. Integration Assessment for `study-video-studio`（集成适配评估）

### 3.1 Remotion 兼容性分类

| 兼容性级别 | 对应 Skill / 模块 | 说明 |
|---|---|---|
| **Native（原生可移植到 Remotion 4 + React 18）** | `remotion-candlestick`、`remotion-vinyl-player`、`remotion-3d-ticker`、`light-spotlight-render`（去掉 GSAP 改用 `useElasticTimeline` `u` 驱动 SVG `<mask>`）、`disney-animation-rule-skill`（纯函数数学规则）、`brand-launch-video-star`（节奏与镜头连续性法则） | 100% 由 `frame` / `u` 决定状态，无外部运行时，无浏览器截图黑盒。注意 `remotion-candlestick` 原文基于 React 19 + Tailwind v4，迁移到我们引擎（React `18.3.1` + 内联样式）只需改写为纯内联 CSS/Canvas 即可。 |
| **Bridgeable（需小幅桥接改造）** | `fisheye-motion`（WebGL Shader 可直接改写成带 `--gl=angle` 渲染提示的组件，或降级为 CSS `radial-gradient` 暗角 + `mix-blend-mode` 荧光笔高亮）、`wechat-2d-render` / `ruler-progress-render`（其 Remotion 插件骨架可抽取出 UI/标尺动效写入标准组件） | 含 WebGL 的版本在部分无 GPU 云端环境可能触发 headless 渲染失败，建议对纯 CSS/SVG 降级版本做原生封装，WebGL 版本仅作增强选项。 |
| **Separate Pipeline（独立渲染管线，仅作本地预渲素材源）** | `threejs-earth-render`（Three.js + Puppeteer）、`3d-chladni-render`（Electron 导出）、`perspective-illusion`（Three.js + Playwright 4-pass）、`colorize`（Python + `moderngl` OpenGL 3.3）、`printed-curtain-render`（p5.js 交互物理）、`claude-typer`（依赖远端站点 `laosunwendao.com`） | 均依赖 Electron / Playwright / OpenGL / p5.js 或外网 CDN，**绝不能塞进 `build_cloud_bundle.py` 的纯净 `.zip`**；只适合本机预渲出 `.mp4` / 透明 ProRes `.mov` 后，在本地合成阶段用 `<OffthreadVideo>` 挂载。 |
| **Pattern-Only（仅吸收方法论与 QA 规范）** | `pixel2motion`（CSS Keyframe 20:50:30 节拍、`butt` 线帽 `1 1` 描边表、tip glint、品牌人格参数表）、`procedural-fish-render`、`vibe-motion/sound`（动作-音效语义映射表与 FFmpeg 能量检查思路） | 其交付形态是独立 HTML 或外部仓库脚本，我们吸收其数学公式、节奏配比与门禁方法论即可。 |

### 3.2 对 Study Video Studio 五大模块的精准映射

| 目标模块 | 可直接落地的美化方案 |
|---|---|
| **`math` 包（暗黑 3b1b `#0B0E14`）** | ① `DarkBoardStage` + `FormulaBlock` 引入 **无框黑板直出模式**（去掉 `surface` 圆角卡片壳与阴影）+ `light-spotlight-render` 的聚光灯锥形扫字/扫公式高光（`<feGaussianBlur stdDeviation="0 19">`）；<br>② 引入 `remotion-candlestick` 的 **HiDPI `<canvas>` 逐帧生长柱/K 线/误差棒渲染器**（空心阳线/实心阴线语义色 `#38BDF8` / `#FB7185`），适合高密度试次曲线与金融/统计动力学课程。 |
| **`psych` 包（暖白期刊 `#FAF9F6`）** | ① 改造 `EditorialCard` 与 `Layouts.tsx`，提供 **`editorialRule`（纯刊头细线分栏，零圆角、零投影、零白底卡片框）** 变体，靠字重、`eyebrow` 眉标与顶部 `2px` 语义色线建立《Nature Reviews》/《Economist》期刊质感；<br>② 吸收 `fisheye-motion` 的 **`multiply` 混合模式荧光笔高亮扫入**，在口播关键词到达 `cueWindow` 时用柔和陶土红/琥珀荧光笔划过结论句，替代生硬的徽章弹窗；<br>③ 对 `BrainSchematic` 的跨脑区脉冲通路应用 `pixel2motion` 的 **`butt` 线帽 `1 1` 描边 + `tip glint` 末端光点**，避免交叉通路描边时出现起点圆点或断点跳变。 |
| **`bio` 包（奶油包豪斯 `#F1E9DA`）** | ① 应用 `disney-animation-rule-skill` 的 **中心差分速度→挤压拉伸 + 接触支点锁定**：让 `BIO-*` 半剖细胞器/分子在 `DockLock`、`SnapInsert` 发生啮合碰撞的 `impact` 瞬时产生 `4%–8%` 体积守恒形变（沿运动切线拉伸、接触面压缩），而非整体呆板平移；<br>② 应用 `brand-launch-video-star` 的 **次级图层延迟 2–6 帧** 与 **20:50:30 黄金分割相位表**，避免酶切/转运同帧齐动。 |
| **`motion` 通用库（`engine/src/motion/`）** | ① 在 `curves.ts` 新增黄金分割 `phaseSplit(u, 0.2, 0.5, 0.3)` 与运动导数采样器 `sampleVelocity2D`；<br>② 在 `reveal/` 或 `camera/` 新增 `SpotlightMask`（借鉴 `light-spotlight-render`）与 `HighlighterSweep`（借鉴 `fisheye-motion` `multiply`/`screen` 高亮条）；<br>③ 升级 `DrawPath.tsx` 线帽与 `tipGlint` 选项。 |
| **`cloud-docs`（云端协议与 `.zip` 打包）** | `build_cloud_bundle.py` 打出的三科 `.zip` 是给云端 AI 读的纯净源码包（只含 `core` + 单科 `packs/<id>` + `engine/src` 精简子集）。因此：<br>① 新增 React 组件必须 **零外部 npm 依赖、零 CDN 字体/脚本 URL**，确保 `npx tsc --noEmit` 与无网渲染 100% 通过；<br>② 同步精简更新 `packs/*/docs/05_创意美学与动画师指南.md` 与 `组件与版式速查.md`，用 **“禁止所有卡片套壳，优先无框直出 + 细线分栏 + 荧光笔/聚光灯焦点”** 引导棒 2 云端导演改掉 AI 卡片惯性。 |

### 3.3 四维量化评分（1–5 分）

| 评估对象 | Visual Impact<br>(视觉提升) | Integration Effort<br>(集成成本, 1最低) | Remotion Fit<br>(Remotion 契合度) | Cloud-AI Friendliness<br>(云端包友好度) |
|---| :---: | :---: | :---: | :---: |
| **整体仓库均值** | **4.2 / 5** | **3.2 / 5** | **3.0 / 5** | **2.8 / 5** |
| **A. 设计与动效模式**（`light-spotlight-render` 遮罩、`disney-animation` 相位/差分、`pixel2motion` 描边、`brand-launch` 反套路规则） | **4.8 / 5** | **1.5 / 5** | **5.0 / 5** | **5.0 / 5** |
| **B. 原生 Remotion 组件**（`remotion-candlestick`、`remotion-3d-ticker`、`remotion-vinyl-player`、`fisheye` 高亮模式） | **4.3 / 5** | **2.2 / 5** | **5.0 / 5** | **4.5 / 5** |
| **C. 外部 3D / Shader 管线**（`threejs-earth`、`3d-chladni`、`perspective-illusion`、`colorize`） | **4.9 / 5** | **4.8 / 5** | **1.5 / 5**（需外部预渲视频） | **1.0 / 5**（不可进云端包） |
| **D. 音效工作流**（`vibe-motion/sound` 语义分类 → 拓展本地 `sync_audio_and_mix.py`） | **3.8 / 5** | **2.0 / 5** | **4.5 / 5** | **4.5 / 5**（沿用 `SfxCue` ID） |

### 3.4 诚实踩坑预警（Honest Pitfalls）

1. **无许可证 + 已停止维护**：`vibe-motion/skills` 仓库无 `LICENSE` 且主页声明不再维护；**不可整段复制其第三方依赖脚本用于商业分发**，最安全的方式是吸收其公开的动画数学/SVG 滤镜/CSS 设计模式并用我们的 TypeScript + `elasticTimeline` 原生重写。
2. **隐藏的外网 CDN 陷阱**：`light_spotlight_template.html` 硬编码引用 `cdnjs.cloudflare.com/.../gsap/3.12.2/gsap.min.js`；`remotion-vinyl-player/assets/VinylPlayer.tsx` 硬编码 `transparenttextures.com` 和 `images.unsplash.com`；`threejs-earth-render` 依赖 CDN Three.js；`claude-typer` 甚至远程渲染 `laosunwendao.com`。这些在离线/沙盒云端环境中会直接导致 `delayRender` 超时或图片裂图。
3. **版本与样式栈差异**：`remotion-candlestick` 假设 **Remotion `4.0.438` + React 19 + Tailwind v4**，而 `d:\agent\study-video-studio\engine\package.json` 锁定 **`remotion: ^4.0.220` + `react: ^18.3.1` + 纯内联样式**。直接照搬 TSX 会报 React/Tailwind 类型或样式失效问题。
4. **物理状态与乱序渲染冲突**：虽然 `disney-animation-rule-skill` 与 `remotion-candlestick` 严守纯函数 `f(frame)`，但 `printed-curtain-render`（p5 Verlet）属于帧间累加物理模拟——若直接搬进 Remotion 多进程并行抽帧（`render_contact_sheet.py` 或多并发 MP4），画面会撕裂或每帧重置。
5. **云端包体积与算力红线**：`build_cloud_bundle.py` 的核心优势是把单科打成紧凑 `.zip`。切忌将 `puppeteer`、`three`、`moderngl` 或大体积 `.mp3`/图片素材打包进 `dist/*.zip`。

---

## 4. 3 Concrete Adoption Proposals（三阶段可落地改造方案）

> 以下方案严格遵循 `build_cloud_bundle.py` 单一真源打包架构，精准指明 `d:\agent\study-video-studio\` 下的目标文件。

### 方案一：Quick Win（0.5–1 天 · 零新依赖）—— “去卡片壳”与杂志级焦点高光

**目标**：立竿见影消除 `Layouts.tsx`、`EditorialCard.tsx`、`FormulaBlock.tsx` 的“圆角白底/暗底卡片套壳感”，让画面立刻呈现杂志编辑部与 3b1b 黑板质感。

* **改动路径与内容**：
  1. `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx`：
     * 为 `CompareDual`、`OverviewZoom` 增加可选 prop `chrome?: 'card' | 'hairline' | 'frameless'`（保持默认向后兼容，样板集显式切为 `'hairline'` 或 `'frameless'`）：`hairline` 模式去掉 `borderRadius: 14`、`boxShadow` 与实心 `backgroundColor`，仅保留顶部 `3px` 语义色线与 `1px` 分隔细线。
  2. `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx`：
     * 增加 `variant?: 'card' | 'editorial' | 'callout'`：`editorial` 去掉外框阴影与背景底色，放大 `metric.value`（30px→42px）形成《Vox》/《Nature》式纯排版张力；新增可选 `highlightSweep?: number`（0..1），用 `mix-blend-mode: multiply` 渲染一条从左向右扫过的暖琥珀/陶土红荧光笔高光带（借鉴 `fisheye-motion`）。
  3. `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx`：
     * 增加 `frameless?: boolean`：开启时移除外层 `surface` 卡片与 `boxShadow`，让 KaTeX 公式直接浮于 `DarkBoardStage` 径向聚光黑板上，活跃行仅用左侧发光细线 + `feGaussianBlur` 柔光底衬聚焦。
  4. `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md` & `d:\agent\study-video-studio\packs\psych\docs\05_创意美学与动画师指南.md`：
     * 补充 2 条铁律：默认优先 `chrome="hairline"` / `frameless`；同一屏内禁止超过 1 处带框卡片；同镜多元素入场强制错峰 `10%–20%`。

### 方案二：Medium Upgrade（2–3 天 · 纯 TS/SVG/Canvas）—— 聚光灯/高能绘图原语 + 迪士尼相位与丰富离线 SFX

**目标**：把 `vibe-motion/skills` 最惊艳的视觉原语与动作工程规则原生化写入 `engine/src/motion/` 与 `sync_audio_and_mix.py`，云端与本地同时生效且零外部依赖。

* **改动路径与内容**：
  1. `d:\agent\study-video-studio\engine\src\motion\curves.ts` & `d:\agent\study-video-studio\engine\src\motion\index.ts`：
     * 新增 `goldenCascade(u)`（按 `pixel2motion` 的 `20% 预备 : 50% 主动作 : 30% 余韵` 自动切分三段进度）及 `sampleMotionVelocity(fn, u, dt)`（借鉴 `disney-animation-rule-skill` 的纯函数中心差分导数，直接驱动拉伸/拖影强度）。
  2. `d:\agent\study-video-studio\engine\src\motion\camera\SpotlightSweep.tsx`（新建）& `d:\agent\study-video-studio\engine\src\motion\index.ts`：
     * 将 `light-spotlight-render` 改写为纯 Remotion SVG 组件（无 GSAP）：支持 `pivotX/pivotY` 顶锥支点摆动、`stdDeviation="0 19"` 纵向辉光，以及由 `useElasticTimeline` 的 `u` 驱动的扫光揭示遮罩，完美融入 `DarkBoardStage` 片头/定理揭示。
  3. `d:\agent\study-video-studio\engine\src\motion\path\DrawPath.tsx`：
     * 默认切换为 `strokeLinecap="butt"` + `pathLength={1}` + `strokeDasharray="1 1"`，并增加 `tipGlint?: boolean` 选项（在描边末端绘制一个由 `pulseBell` 控制透明度的径向微光点），彻底根除多段曲线/脑区通路描边时的起笔圆点与断点闪烁。
  4. `d:\agent\study-video-studio\engine\src\packs\math\CandlestickCanvas.tsx`（新建）& `d:\agent\study-video-studio\engine\src\packs\math\index.ts`：
     * 移植 `remotion-candlestick` 的 HiDPI `<canvas>` 逐帧绘制架构，支持金融 K 线/高密度时间序列箱线（空心阳柱 + 实心阴柱 + 22 帧底部生长 `easeOutCubic`），补齐 `math` 包在高频金融/试验序列可视化上的空白。
  5. `d:\agent\study-video-studio\engine\scripts\sync_audio_and_mix.py`：
     * 在 `synth_sfx_samples(sfx_id)` 中按 `vibe-motion/sound` 的动作语义扩充 4 种高质感离线合成音效：`WHOOSH`（确定性伪随机粉噪经双二阶扫频低通，适合光锥/转场扫过）、`PAPER_SLIDE`（适合 `psych` 期刊翻页与荧光笔划过）、`LOCK_THUD`（低频阻尼正弦+短瞬态咔嗒，适合 `bio` 分子咬合与 `math` 公式锁定）、`GLINT_PING`（轻柔泛音点亮）。

### 方案三：Deep Integration（1–2 周 · 混合本地预渲工作流）—— 外部 3D/Shader 电影级片头过场 + 可选 CC0 音效库

**目标**：在不污染云端轻量化 `.zip` 包的前提下，把 `threejs-earth-render`、`3d-chladni-render`、`colorize`、`perspective-illusion` 等重型外挂渲染器接进本机终片管线。

* **改动路径与内容**：
  1. `d:\agent\study-video-studio\engine\scripts\render_motion_plate.py`（新建）& `d:\agent\study-video-studio\engine\scripts\local_gsv_finalize.py`：
     * 本机终片阶段增加可选 `--plate` 预渲调度器：调用外部 `3d-chladni-render`（透明 ProRes MOV，适合物理波动/声沙/神经振荡概念片头）或 `colorize`（将静态教材历史图片转为黑白→彩色的丁达尔旋焦片段），输出到 `engine/public/plates/<EpId>/`。
     * 云端 `Episode.tsx` 只传一个占位 `<HeroStage>` 或元数据标记，本机复渲染时通过条件挂载 `<OffthreadVideo>` 叠入预渲片头/过场，**`build_cloud_bundle.py` 打包时自动忽略 `public/plates/`**，保持云端 `.zip` 轻量。
  2. `d:\agent\study-video-studio\engine\public\sfx\`（本地目录）& `d:\agent\study-video-studio\engine\scripts\sync_audio_and_mix.py`：
     * 参照 `vibe-motion/sound` 的 Freesound CC0 筛选规范，在本机预置一套 ≤15 条精挑 CC0 `.wav` 音效（如真实纸张摩擦、物理快门、木质/机械轻敲）；`sync_audio_and_mix.py` 优先匹配 `public/sfx/<SFX_ID>.wav`，缺失时无缝回退至方案二的 `synth_sfx_samples()`。
  3. `d:\agent\study-video-studio\core\docs\08_本地配音与入库指南.md`：
     * 补充本机外部 3D/Shader 过场片源挂接与 CC0 音效校验说明。

---

## 5. Interactive HTML Demo Spec（交互式 HTML 标杆演示规范）

> 本规范可直接交给前端/HTML 构建器生成单文件零依赖 HTML，用于向用户直观展示 **`vibe-motion/skills` 精华融合进 `study-video-studio` 后“去卡片味”的签名级质感**。

### 5.1 演示概念：《Spotlight × Split-Fill × HiDPI Pulse》双主题无框科研舞台
* **画布规格**：单文件自包含 HTML，内置 `1280×720`（16:9）响应式舞台，**零外部 CDN（纯原生 HTML5 SVG + `<canvas>` + CSS + ES6）**。
* **核心对比卖点**：同一个演示支持右上角一键切换 **Math Dark（3b1b 黑板 `#0B0E14`）** 与 **Psych Editorial（暖白期刊 `#FAF9F6`）**，全片**零圆角卡片框、零厚阴影**，只靠光锥、排版层级、自相交无瑕描边、荧光笔混合模式与 HiDPI Canvas 柱状生长传达高级感。

### 5.2 四幕精确时间轴与视觉配方（总时长 `4000ms`，支持进度条拖拽与 `0.25x` 慢放）

| 时间窗 (`ms`) | 镜头/层 | 核心视觉技术（对应源码来源） | 精确参数与缓动配方 |
|---|---|---|---|
| `0 – 1600` | **Act 1：顶锥聚光灯扫字揭示** | `light-spotlight-render` 双层文字 + SVG `<mask>` + 垂直辉光滤镜 | • 底层文字色：Dark `#334155` / Editorial `#CBD5E1`；顶层亮字：Dark `#F1F5F9` / Editorial `#1C2430`<br>• 滤镜：`<feGaussianBlur stdDeviation="0 18">` + `<feFlood>`（Dark `#38BDF8` @ `0.55`；Editorial `#C68B2C` @ `0.28`）<br>• 灯锥围绕顶部支点 `(640, 60)` 从 `-28°` 摆至 `+28°` 再回中，缓动 `cubic-bezier(0.45, 0, 0.55, 1)`，末尾 `1200–1600ms` 灯罩扩放覆盖全标题后静息。 |
| `900 – 2500` | **Act 2：无瑕曲线描边 + 笔尖闪光** | `pixel2motion` 黄金分割 `20:50:30` + `butt` 线帽 `1 1` + `tip glint` | • 舞台左侧绘制一条自相交“∞ / 双环反馈”矢量路径（`pathLength="1"`，`stroke-linecap="butt"`，`stroke-dasharray="1 1"`）<br>• 分两段控制以消除交叉口抢跑，全局时间映射按 `20% 预备 (180ms)` + `50% 描边 (800ms, cubic-bezier(0.16, 1, 0.3, 1))` + `30% 余韵 (420ms)`<br>• 半径 `14px` 的径向渐变微光点（`#38BDF8` / `#1E3A5F`）通过 `svgPath.getPointAtLength(p * totalLen)` 实时紧贴笔尖移动。 |
| `1800 – 3200` | **Act 3：荧光笔直出结论 + 运动拉伸指示器** | `fisheye-motion` `mix-blend-mode` + `disney-animation` 中心差分压扁 | • 下方无框结论短句出现（仅 `1px` 顶部细线 + `eyebrow` 眉标），关键词下方一条矩形高亮条从左向右展开（`width: 0% → 100%`，`380ms`，`easeSnapOut: 1 - (1-t)^5.6`）<br>• Dark 下高亮条 `#FBBF24` + `mix-blend-mode: screen`；Editorial 下高亮条 `#FDE68A` + `mix-blend-mode: multiply`<br>• 指示锚点跳跃落位时根据 `sampleVelocity` 在接触瞬间施加 `scaleX(1.10) scaleY(0.91)`（底边锚定防漂移），`160ms` 阻尼回弹至 `1.0`。 |
| `2200 – 3800` | **Act 4：HiDPI Canvas 逐根生长柱/K 线序列** | `remotion-candlestick` `dpr` `<canvas>` + 22 帧底部生长 | • 舞台右侧为 `560×340` `<canvas>`（按 `devicePixelRatio` 缩放），绘制 `28` 根高低错落的动态试验/K 线柱<br>• 每根柱在 `appearTime` 到达后历时 `360ms`（约 `22` 帧 @ 60fps）由底端向上生长，应用 `easeOutCubic`；上涨/正向柱用 `15%` 透明填充 + `1.5px` 亮边框，下降/误差柱用实心对比色，彻底告别扁平矩形条。 |

### 5.3 交互与质检控件 Spec（对齐 `pixel2motion` Showcase 规范）
* **底部控制条**：
  1. `Play / Pause` 按钮 + **点击舞台重播**；
  2. **时间轴滑块（`0 – 4000ms`）**：拖动时将全页面状态切换为纯函数 `renderAt(tMs)` 求值（同步驱动 SVG `mask` 角度、`stroke-dashoffset`、`getPointAtLength`、`canvas` 重绘），可直接验证“任意帧确定性”；
  3. **`0.25x` 慢动作开关**：直观暴露预备动作、交叉笔尖闪光与接触挤压细节；
  4. **主题切换 Pill（`Math Dark` ↔ `Psych Editorial`）**：实时切换调色板与 `screen`/`multiply` 混合模式；
  5. **可选 Web Audio 轻量音效开关（默认静音）**：点击激活后在 Act 1/2/3/4 关键 `cue` 触发纯 Web Audio API 合成的短促 `whoosh`（滤波噪音）与 `ping`（双正弦包络），演示声画咬合效果。
