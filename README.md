# Personal AI Study Workbench · 个人 AI 学习工作台 v3.5

> 一套集 **「多学科教学动画自动生成 + 原厂动效检阅台 + Obsidian 沉浸学习驾驶舱 + 纯文本分级阅读规范 + 流式 AI 伴读与手机端离线学习包」** 于一体的完整本地工作台系统。

---

## 一、系统扩展后全景架构

```text
personal-ai-study-workbench/
├── study-vault/                       # 1. Obsidian 学习控制台与知识库
│   ├── 00_Dashboard/                  #    学习总览驾驶舱 + 系统全景活手册
│   ├── 01_Courses/                    #    全 8 门课程（含基础/进阶双版配对、视频课、技能课）
│   ├── _scripts/                      #    B站 PyAV 拉取、外部/V11/动效入库、纯文本自动质检
│   ├── _templates/                    #    纯文本课 / 视频课 YAML 标准模板
│   └── .obsidian/plugins/
│       └── study-workbench-bridge/    #    自研插件（双模播放器、驾驶舱、原生 SSE 流式 AI 伴读）
│
├── study-video-studio/                # 2. v3.5 去 AI 卡片味 · 多学科教学动画统一工厂
│   ├── core/docs/                     #    极简 3 页云端协议 + 反 AI 味宪法 + 词语力学路由表
│   ├── packs/{bio,math,psych}/        #    三科专属风格与组件（奶油包豪斯 / 无框3b1b / 暖白期刊）
│   ├── scripts/build_cloud_bundle.py  #    双模打包器（单科合体版 + 1 通用 3 专属拆分版）
│   ├── engine/                        #    Remotion 4.0.548 + GSAP 3.15.1 + @remotion/paths + KaTeX
│   ├── dist/                          #    7 个开箱即用的云端 AI `.zip` 交付包 + 上传指南
│   └── workspace/
│       ├── motion_research/           #    8 个开源动效/视频引擎深度调研报告
│       ├── motion_decision_studio.html#    瑞士编辑部风格动效选型决策台
│       ├── *_contact_sheet.png        #    无框 3b1b / Nature Editorial 标杆实渲抽帧拼图
│       └── upstream_showcases/        #    原厂真片放映厅 + 通用 14 核 & 三科专属组件实景 HTML
│
├── .agents/skills/                    # 3. 配套 5 大工作台专属 Agent Skills
│   ├── study-workbench-system/        #    全栈系统总索引
│   ├── study-companion/               #    反焦虑伴读、3 分钟收尾与盲点抽考规则
│   ├── study-text-lesson/             #    ≤5,500 字 AI 全可见纯文本教学规范
│   ├── video-triage/                  #    抖音/B站音画交叉速读分诊
│   └── gsv-tts/                       #    本机 CPU GPT-SoVITS 23 角色配音闭环
│
├── tools/transcribe.py                # 4. 本机 faster-whisper 离线字幕转写桥接
├── exports/                           # 5. 手机端离线 Obsidian + 对话 AI 伴读资料包（全 8 课）
└── sync_from_local.py                 # 6. 一键从本地工作区增量同步并自动脱敏脚本
```

---

## 二、近期核心扩展特性（v3.3 → v3.5）

1. **视频工厂去“AI 卡片味”与“零大段文字”电影化升级**
   - 底层接入真实 **`gsap 3.15.1`**、**`@remotion/paths`**、**`@remotion/noise`**，重构通用 **4 层 14 核 + 6 逻辑模板**（`ThemeTokenContext` 三科无框自动换肤、`SplitMaskText`、`RoughAnnotation`、`CameraRig`/`CameraCut`、`SignalBeam`、`MorphPath`、`StageGrain`/`LightLeakOverlay`）。
   - 全舞台支持 `showSubtitle?: boolean`；中段画面取消笨重标题栏与大段阅读文字，抽象机制采用 **2–6 字核心词 + 逻辑动效**（词语力学）驱动。
   - 重做 `Math-Demo-E01`（无框 3b1b 黑板）与 `Psych-Demo-E01`（Nature 暖白期刊）标杆并实渲 Contact Sheet 验证。
2. **双模云端交付包（`study-video-studio/dist/`）**
   - **单包即拖即用版**：`StudyVideoStudio_{Math,Psych,Bio}_CloudBundle.zip`（适合拖进临时云端对话窗口直接运行 `tsc` 校验）。
   - **模块化拆分版（`dist/split/`）**：`1 个通用精华 Core.zip + 3 个学科专属 Pack.zip`（适合 Claude / ChatGPT Projects 或 Gemini Gem 常驻底座）。
3. **纯文本阅读与基础/进阶双版本体系**
   - 确立 [`study-text-lesson`](.agents/skills/study-text-lesson/SKILL.md) 规范与自动化质检 [`validate_text_course.mjs`](study-vault/_scripts/validate_text_course.mjs)（严控 `≤ 5,500` 字符、公式人话译注、反剧透折叠自检）。
   - 完成计算认知课程全 8 课 **Stage 1 基础速通版**（`motor-adaptation-foundations`）与 **Stage 2 进阶硬核与复试版**（`motor-adaptation-advanced`）双向配对，附带 `exports/` 手机阅读学习包。
4. **原厂样片放映厅 & 组件实景展厅**
   - 收录 8 大开源动效/引擎源码调研报告与实时 `GSAP 3.15.1` 通用/三科实景检阅页。

---

## 三、快速上手与本地还原

1. **安装视频引擎依赖**：
   ```powershell
   cd study-video-studio/engine
   npm install
   npx tsc --noEmit
   ```
2. **启用 Obsidian 工作台**：
   - 用 Obsidian 打开 `study-vault/` 目录，允许社区插件（`community-plugins.json` 中已声明 `homepage`、`dataview`、`recent-files-obsidian`、`obsidian-excalidraw-plugin` 与自研 `study-workbench-bridge`）。
   - 将 `study-vault/.obsidian/plugins/study-workbench-bridge/data.example.json` 复制为 `data.json` 并填入你自己的兼容 OpenAI 接口与 Key。
3. **还原原厂样片放映厅第三方素材（可选）**：
   - 在 `study-video-studio/workspace/upstream_showcases/real-gsap/` 运行 `npm install` 即可激活真实本地 `GSAP 3.15.1` 插件给所有交互预览页供电。

---

## 四、安全与仓库边界声明

- 本公开仓库已通过自动化安全与体积过滤（见 `.gitignore` 与 `sync_from_local.py`）：
  - **已彻底剔除**插件真实 API Key（`data.json` 已脱敏为 `data.example.json`）、`.env`、B 站 Cookies（`bili-cookies.txt`）及 Obsidian 本地运行态 `.workbench/`。
  - **已忽略** `node_modules/`、本地渲染完成的数 GB MP4/WAV 视频音频文件以及第三方克隆展示仓库。
