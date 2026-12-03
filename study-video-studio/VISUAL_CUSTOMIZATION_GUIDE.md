# Study Video Studio · 视觉与组件精修路径手册

> **用途**：记录所有控制画面风格、舞台外壳、版式容器、参数化组件、标杆 Demo 与打包脚本的精确本地路径，方便后续随时重绘、去“AI 味”、换视觉风格并一键重出云端 `.zip`。
>
> **原厂样片放映厅与组件预览**：双击 `d:\agent\study-video-studio\workspace\upstream_showcases\打开原厂样片放映厅.bat`（启动本地 `http://127.0.0.1:8765/`），可直接预览 `index.html`（原厂样片放映厅）、`core_components_preview.html`（14 通用积木三科换肤预览）与 `discipline_packs_preview.html`（三科专属组件画廊）。

---

## 一、改完代码后怎么看效果与重新打包（三行命令）

```powershell
# 1. 启动交互式 Remotion Studio 实时拖动看每一帧（最适合调视觉样式）
cd d:\agent\study-video-studio\engine
C:\Users\Mechrevo\AppData\Local\Programs\nodejs\npm.cmd run studio

# 2. 一键抽 6–9 帧拼图快速对比改动前后的整体观感
C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe scripts/render_contact_sheet.py --episode Math-Demo-E01
C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe scripts/render_contact_sheet.py --episode Psych-Demo-E01

# 3. 改满意后，一键产出 Merged (dist/*.zip) + Modular Split (dist/split/*.zip) + 上传指南
C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe d:\agent\study-video-studio\scripts\build_cloud_bundle.py --all
```

---

## 二、数学与动力学包（暗黑 3b1b 风）修改路径

根目录：`d:\agent\study-video-studio\engine\src\packs\math\`

| 想改什么 | 精确文件路径 | 说明 |
|---|---|---|
| **配色与字体** | `d:\agent\study-video-studio\engine\src\packs\math\theme.ts` | 修改黑板底色、语义色（青/琥珀/珊瑚/翡翠/紫）、字体族 |
| **黑板背景、网格、字幕条与进度条** | `d:\agent\study-video-studio\engine\src\packs\math\DarkBoardStage.tsx` | 改径向背景、去掉/调整网格、调整底部字幕条高度与样式 |
| **KaTeX 公式样式与公式变形** | `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx` | 无框黑板直出 `FormulaBlock`（可选 `variant="accent"`）+ `TexMorph` 平滑项高亮变形 |
| **坐标系、非线性扭曲与切线追踪** | `d:\agent\study-video-studio\engine\src\packs\math\CoordinatePlane.tsx` | 边缘渐隐坐标网格、`warpStrength`/`warpProgress` 空间扭曲、`valueTracker` 实时切线与斜率 |
| **相平面向量场与轨迹** | `d:\agent\study-video-studio\engine\src\packs\math\PhasePortrait.tsx` | 改向量场箭头密度/风格、固定点造型、流形虚线 |
| **概率分布曲线** | `d:\agent\study-video-studio\engine\src\packs\math\DistributionPlot.tsx` | 改高斯 / Student-t 填充、离群标线、HDI 阴影 |
| **矩阵组件** | `d:\agent\study-video-studio\engine\src\packs\math\MatrixGrid.tsx` | 改方括号造型、格子边框与高亮样式 |
| **势能面 / 损失地形** | `d:\agent\study-video-studio\engine\src\packs\math\EnergyLandscape.tsx` | 改势能渐变与滚动球造型 |
| **时域 ↔ FFT 频谱** | `d:\agent\study-video-studio\engine\src\packs\math\SignalSpectrum.tsx` | 改波形与频谱柱样式 |
| **标杆样板集（云端对齐参照）** | `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` | 改完组件后同步更新此样板，云端 AI 会直接模仿它的画风 |
| **云端 AI 视觉提示词与速查** | `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md`<br>`d:\agent\study-video-studio\packs\math\docs\组件与版式速查.md` | 若调整了审美原则或组件 Props，顺手同步这两份文档 |
| **数学符号同音表（门禁）** | `d:\agent\study-video-studio\packs\math\pack.json` | 增删希腊字母、缩写与同音映射 |

---

## 三、心理学与认知神经包（暖白期刊风）修改路径

根目录：`d:\agent\study-video-studio\engine\src\packs\psych\`

| 想改什么 | 精确文件路径 | 说明 |
|---|---|---|
| **莫兰迪色板与字体** | `d:\agent\study-video-studio\engine\src\packs\psych\theme.ts` | 修改暖白纸底、藏青/陶土红/鼠尾草绿/琥珀/灰紫、衬线/无衬线字体 |
| **期刊页框、刊头与字幕带** | `d:\agent\study-video-studio\engine\src\packs\psych\EditorialStage.tsx` | 改外框、右上角刊头、底部字幕条风格与高亮方式 |
| **无框杂志排版块（`EditorialBlock`）** | `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx` | 已去白底圆角框与阴影，改为 `EditorialBlock`（2px 左侧色条 + 眉标 + 杂志排版；保留 `EditorialCard` 兼容别名） |
| **脑区 ROI 矢量底图与通路** | `d:\agent\study-video-studio\engine\src\packs\psych\BrainSchematic.tsx` | 替换更精细的脑轮廓 SVG path、微调 13 个脑区坐标、病灶与脉冲样式 |
| **实验范式时间轴** | `d:\agent\study-video-studio\engine\src\packs\psych\ParadigmTimeline.tsx` | 改试次卡片与 7 种微图标造型 |
| **分组柱状误差棒图** | `d:\agent\study-video-studio\engine\src\packs\psych\GroupStatPlot.tsx` | 改柱体风格、误差棒、随机基线与显著性括号 |
| **多通道 EEG / ERP 波形** | `d:\agent\study-video-studio\engine\src\packs\psych\SignalTrace.tsx` | 改通道波形线宽、成分时窗阴影与时间轴 |
| **RDM / RSA 热图** | `d:\agent\study-video-studio\engine\src\packs\psych\RDMHeatmap.tsx` | 改热图色带（`heatColor`）与格子尺寸 |
| **DDM 漂移扩散累加器** | `d:\agent\study-video-studio\engine\src\packs\psych\DDMAccumulator.tsx` | 改随机游走轨迹与上下边界样式 |
| **认知架构流程图** | `d:\agent\study-video-studio\engine\src\packs\psych\CognitiveFlow.tsx` | 改节点框、箭头与连线标签样式 |
| **标杆样板集（云端对齐参照）** | `d:\agent\study-video-studio\engine\src\episodes\Psych-Demo-E01\Episode.tsx` | 改完组件后同步更新此样板，作为云端 AI 唯一审美锚点 |
| **云端 AI 视觉提示词与速查** | `d:\agent\study-video-studio\packs\psych\docs\05_创意美学与动画师指南.md`<br>`d:\agent\study-video-studio\packs\psych\docs\组件与版式速查.md` | 同步美学约束与组件 API 说明 |
| **心理/神经缩写同音表（门禁）** | `d:\agent\study-video-studio\packs\psych\pack.json` | 增删 EEG/fMRI/V1/DMN 等缩写规则 |

---

## 四、跨学科共享版式、动效与生化包路径

| 模块 | 精确文件路径 | 说明 |
|---|---|---|
| **6 套无框共享版式骨架** | `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx` | 已去除圆角卡片壳，改用 1px 发丝线与大留白建立层级 |
| **通用动效与手绘标注（Motion V2）** | `d:\agent\study-video-studio\engine\src\motion\` | `curves.ts`（`easeEO`/`easeEI`/`springSmooth`）、`text/{SplitMaskText,NumberTicker}.tsx`、`annot/RoughAnnotation.tsx`、`camera/{CameraRig,CameraCut,FocusLens,XRayPeel}.tsx`、`path/{DrawPath,MorphPath,SignalBeam,FollowPath}.tsx` |
| **通用基础图表（annot）** | `d:\agent\study-video-studio\engine\src\annot\` | `CausalGraph`、`PathwayMap`、`StepFlow`、`Timeline`、`BarGrowChart`、`SplitCompare`、`CalloutLine`（读取 `useStageTheme()`） |
| **舞台底座、换肤与弹性时间轴** | `d:\agent\study-video-studio\engine\src\stage\elasticTimeline.ts`<br>`d:\agent\study-video-studio\engine\src\stage\{ThemeTokenContext,StageGrain,LightLeakOverlay}.tsx`<br>`d:\agent\study-video-studio\engine\src\lib\anim.ts` | `useElasticTimeline`（含 `exitU`）、`StageThemeProvider`、`StageGrain`、`LightLeakOverlay`、`cueWindow`、`sub`、`cascade` |
| **生化包统一入口、舞台与生物资产** | `d:\agent\study-video-studio\engine\src\packs\bio\index.ts`<br>`d:\agent\study-video-studio\engine\src\stage\BauhausStage.tsx`<br>`d:\agent\study-video-studio\engine\src\assets\scientific\` | `BauhausStage`、`CamZoomStage`、6 大机械动作与 4 抽屉 35+ 细胞/分子资产一站式导出 |
| **3 页超精简协议与双模打包器** | `d:\agent\study-video-studio\core\docs\`（含 `05_通用积木点菜卡与反AI味宪法.md`）<br>`d:\agent\study-video-studio\engine\scripts\validate_episode.py`<br>`d:\agent\study-video-studio\scripts\build_cloud_bundle.py` | 极简 2 棒协议 + 反 AI 味宪法、门禁脚本、双模打包（`dist/*.zip` + `dist/split/*.zip`） |

---

## 五、纯文本阅读规范与 Obsidian 排版路径

| 模块 | 精确文件路径 | 说明 |
|---|---|---|
| **纯文本生产规范 Skill** | `d:\agent\.agents\skills\study-text-lesson\SKILL.md` | 分流判据、5500 字上限、三件套、双轨收束 |
| **纯文本模板** | `d:\agent\study-vault\_templates\text-lesson.md` | 新建纯文本课骨架 |
| **纯文本自动质检脚本** | `d:\agent\study-vault\_scripts\validate_text_course.mjs` | 校验字数、Frontmatter、公式译注与双轨收束 |
| **Obsidian 居中书页 CSS** | `d:\agent\study-vault\.obsidian\plugins\study-workbench-bridge\styles.css` | 调整 Obsidian 里 `study-reading` 的字体、行高、宽度与配色 |
