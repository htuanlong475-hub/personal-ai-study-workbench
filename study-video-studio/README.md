# Study Video Studio · 多学科教学动画统一工厂

> 一套本地单一真源仓库：**共享 Core 主干（Remotion + KaTeX + 弹性时间轴 + 动词卡点 + 本地 GSV 重渲） + 3 套严格独立学科包（`bio` / `math` / `psych`） + 一键纯净云端 `.zip` 打包器**。

## 三套学科包一览

| Pack ID | 定位 | 视觉风格 | 标杆 Demo | 打包产物 |
|---|---|---|---|---|
| `bio` | 生化与细胞生物学 | 奶油纸底包豪斯（`#F1E9DA`）+ Core8 / BIO-* | `Bio-Demo-E01` | `dist/StudyVideoStudio_Bio_CloudBundle.zip` |
| `math` | 数学、统计与动力学 | 暗黑 3b1b 动态几何黑板（`#0B0E14`）+ KaTeX + 7 大参数化组件 | `Math-Demo-E01` | `dist/StudyVideoStudio_Math_CloudBundle.zip` |
| `psych` | 心理学与认知神经科学 | 暖白 Nature Reviews / Vox 期刊风（`#FAF9F6`）+ 8 大认知/脑科学组件 | `Psych-Demo-E01` | `dist/StudyVideoStudio_Psych_CloudBundle.zip` |

## 高频三行命令

```powershell
# 1. 一键打包单科纯净云端 .zip（拖入云端 AI 窗口跑完一章）
C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe d:\agent\study-video-studio\scripts\build_cloud_bundle.py --all

# 2. 本机 15 秒生成关键帧拼图 Contact Sheet 审片
cd d:\agent\study-video-studio\engine
C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe scripts/render_contact_sheet.py --episode Math-Demo-E01

# 3. 本机 GPT-SoVITS 真声重渲 + 导入 Obsidian
D:\agent\GPT-SoVITS\venv\Scripts\python.exe scripts/local_gsv_finalize.py --episode <EpId> --preset ruanmei --speed 1.08 --render-mode rerender
```
