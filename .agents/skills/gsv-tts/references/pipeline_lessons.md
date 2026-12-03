# 交付包配音成片流水线（V11 课件动画包）

用户丢来一个 `V11_ChXX_..._总包.zip`，要把「云端已经做好画面/时间轴」的课件包配上本机角色语音、出 1080p30 成片时，走这里。

**这跟 `say.py` 合成几句台词是两件事。** 单句/批量台词 → 看 SKILL.md 正文；整包出片 → 走本文档。

工具链在 `D:\agent\pipelines\bio-video-voice\`，2026-11 首用于 Ch03–Ch06 共 34 集，2026-11-28 用于 Ch10 两包共 13 集。

---

## 一、第一步永远是体检

```bash
python D:/agent/pipelines/bio-video-voice/audit.py D:/agent/tmp/ch10
```

（本机没有裸 `python` 命令时用 `/c/Users/Mechrevo/AppData/Local/Programs/Python/Python39/python.exe`。）

输出会按集列出：有没有 mp4、时长、timeline、文稿、音效轨、镜数、轴长。

| 情况 | 路线 | 单集耗时 |
|---|---|---|
| 包里有 mp4 | **A：变速重剪** | 2–3 min |
| 包里没 mp4，只有工程补丁 + timeline + mix_48k.wav | **B：工程重渲** | 8–12 min |

`mix_48k.wav` 是节拍+SFX 预览轨（均值约 −50 dB），**不是配音**。别以为已经配好了。

---

## 二、路线 B：工程重渲（最常见）

### 2.1 认清「补丁」和「底座」

压缩包里的 `_shared_公共资产与底座/Remotion_工程底座/` 可能只是个壳，只有 `src/episodes/`、`src/Root.tsx`、`src/assets/`。
**认完整底座的标志**：`src/theme.ts`、`src/stage/`、`src/lib/`、`scripts/local_gsv_finalize.py` 都在。

完整底座在本机总包里：

```bash
ls -d "/d/agent/V11_子代理全流程总包_V"*"/_shared_公共资产与底座/Remotion_工程底座"
```

**版本必须配对**：包是 V5.0 产物（看 `CHAPTER_INDEX.md` 头、或 `package.json` 的 name）就用 V5.0 底座。V4 和 V5 的 `theme.ts`/`stage`/`lib` 差异很大，混用会编译失败。

### 2.2 建沙盒

```bash
bash D:/agent/pipelines/bio-video-voice/setup_render.sh \
  "/d/agent/V11_子代理全流程总包_V5.0" \
  "/d/agent/tmp/ch10_v01" \
  "/d/agent/tmp/rwork/V5_ch10v01" \
  "Ch10_核糖体"
```

第 4 个参数是**章目录名**，必须和 `_workspace_产物交付区/<这个名字>/` 完全一致。

脚本不碰主工程，`node_modules` 从 V3.0 底座 `mklink /J` 联接（不用 npm install）。

### 2.3 必须手动补一步（重要）

`setup_render.sh` 只拷 `src/episodes`，**不拷 `src/assets/chapter/`**。章节私有素材全在那里，漏了直接编译失败：

```
error TS2307: Cannot find module '../../assets/chapter/Ch10'
```

补：

```bash
cd /d/agent/tmp/rwork/V5_ch10v01/_shared_公共资产与底座/Remotion_工程底座
mkdir -p src/assets/chapter
cp -r "/d/agent/tmp/ch10_v01/Remotion_工程底座/src/assets/chapter/"* src/assets/chapter/
```

然后验证：

```bash
export PATH="/d/agent/node-v22.23.2-win-x64:$PATH"
npx tsc --noEmit
```

**没有报错才继续。** 带着 TS2307 往下跑，render 阶段才炸，白等十几分钟。

### 2.4 出片

```bash
bash D:/agent/pipelines/bio-video-voice/pipeline_render.sh \
  /d/agent/tmp/rwork/V5_ch10v01 "Ch10_核糖体" \
  Ch10-E01 Ch10-E02 Ch10-E03 Ch10-E04 Ch10-E05 Ch10-E06 Ch10-E07
```

每集三步：`local_gsv_finalize.py --render-mode audio-only`（配音 + 按真实语音重算每镜拍数 + 混节拍/SFX + 刷新 Root.tsx）→ `npx remotion render --sequence` → `ffmpeg` 封 H.264 crf18 + AAC 192k，封完立刻删 PNG 序列。

产出：`<沙盒>/_workspace_产物交付区/<章>/<集>/04_成片交付/V11_<集>_<preset>_1080p30.mp4`

**为什么不用官方 `--render-mode rerender`**：它内部用 Python `subprocess` 调 `npx`，在中文临时目录下会 `EPERM: mkdtemp`。拆成 `audio-only` + 手动 `npx` 最可控，产物等价。

### 2.5 换角色

`pipeline_render.sh` 读环境变量 `PRESET`，默认 `ruanmei`：

```bash
PRESET=kafka bash D:/agent/pipelines/bio-video-voice/pipeline_render.sh ... 
```

也支持 `--speed`（默认 1.08，对应约 4.0 字/秒）。改稿后重跑会自动复用未改动台词的干声。

---

## 三、路线 A：变速重剪（包里有 mp4）

```bash
# 1. 生成 TTS 批量（每批 ≤13 句）
python D:/agent/pipelines/bio-video-voice/tts_batch.py /d/agent/tmp Ch03
# 2. 串行合成（务必串行）
bash /d/agent/tmp/run_tts_Ch03.sh
# 3. 逐集重剪
bash D:/agent/pipelines/bio-video-voice/pipeline_fast.sh /d/agent/tmp Ch03-E05
```

产出：`<ROOT>/work/<EP>/<EP>_阮梅配音_紧凑版.mp4`

核心参数在 `retime_plan.py` 顶部：`LEAD=0.15`（字幕先于语音）、`GAP=0.70`（句间呼吸）、`TAIL=2.80`（末镜定格）。
想更紧凑就调小 `GAP`（画面变快）；觉得太赶就调大。

脚本会提示 `min(speed) < 0.85` 的集：说明原时间轴已贴紧语音，硬压会让镜头慢放。

**预览 mp4 码率通常很低**（实测 417–1089 kbps）。如果包里的 mp4 是 `*_preview_*.mp4`，直接封装交付会明显糊，宁走路线 B 重渲。

---

## 四、质检（必做）

```bash
python D:/agent/pipelines/bio-video-voice/qc.py D:/agent/tmp/qcroot
```

`qc.py` 要求结构是 `<root>/<章>/<集>/*.mp4`，所以先把成片归拢到一个临时目录再跑。

合格标准：

- 响度 **−16 ± 1.5 LUFS**
- 有音轨（AAC 48 kHz）
- **帧数 / 30 与时长完全相等**（如 2505 帧 = 83.5 s），不等就是丢帧
- 抽 1–2 帧目检：字幕跟随、中文无乱码、画面不空

```bash
ffmpeg -hide_banner -loglevel error -ss 8 -i in.mp4 -frames:v 1 -vf scale=760:-1 -y chk.png
```

声画对齐简易验证：`silencedetect` 的 `silence_end` 应落在每镜起点 +0.1~0.3 s。

---

## 五、坑位速查（症状 → 修法）

| 症状 | 原因 | 修法 |
|---|---|---|
| `TS2307: Cannot find module '../../assets/chapter/ChXX'` | setup 不拷 `src/assets/chapter` | 手动 `cp -r` 后重跑 `npx tsc --noEmit` |
| 产物路径全错 / 找不到集目录 | `--chapter` 与 `_workspace_产物交付区` 下的章目录名不一致（如包叫 `Ch10_核糖体` 却传 `Ch10`） | 传完整目录名 |
| `EPERM: mkdtemp` / 渲染阶段莫名崩 | 官方 `rerender` 在中文临时目录里 subprocess 调 npx | 拆 `audio-only` + 手动 `npx remotion render` |
| 编译报 theme/stage 模块不存在 | 用了错版本底座（V5 包配 V4 底座） | 版本配对，V4/V5 的 theme/stage/lib 不兼容 |
| Python `FileNotFoundError: \d\...` | `/d/...` 内嵌在 `python -c "..."` 字符串里时 MSYS 不转换 | 先用 `cygpath -w` 转 Windows 路径 |
| ffmpeg `Impossible to open` | concat 列表里写了 `/d/...`，ffmpeg 只认 `D:/...` | `sed 's|^/d|D:|'` 转换 |
| ffmpeg 报一堆 `invalid number` | `xargs -n` 字段数不对（awk 输出 8 列就必须 `-n 8`） | 数清字段再传 |
| 段帧数合计比计划少一帧 | 浮点秒累加 `dstStart` 导致某段多要一帧 | 用 `frame_cursor += n` 整数累加 |
| 后期所有片被判静音 | `ebur128` 先打实时值再打 summary，取了第一个 | 取**最后**一个非静音读数 |
| 中文文件名在 bash 变量里变乱码 | 路径拼接转义问题 | 用 glob 或交给 Python 处理 |
| 磁盘被撑爆 | PNG 序列单集 0.7–1.5 GB | 每集封完立刻 `rm -rf`（脚本已内置） |
| TTS 越跑越慢 / 超时 | 并发合成只排队不加速 | 严格串行，一句返回再发下一句 |
| 主工程被改脏 | 直接在完整底座上跑 | 永远在 `D:\agent\tmp\rwork\V*` 沙盒里做 |

---

## 六、性能基准（Ryzen 8845HS，16 线程，纯 CPU）

| 环节 | 速度 |
|---|---|
| TTS | ~11–12 s/句 |
| 逐帧渲染 1080p | ~15 帧/s |
| 单集路线 B 全流程 | 8–12 min |
| 单集路线 A 全流程 | 2–3 min |

估算总时长：**总句数 × 12 s**（TTS，串行瓶颈）+ **总帧数 ÷ 15**（渲染）+ 少量封装。

实测 Ch10 七集（V5 底座重渲）：102 句 / 27375 帧 → 建沙盒到全部交付约 **80 分钟**（21:03 启动，22:24 收工）。
同批的六集版是 87 句 / 23265 帧。

两个沙盒并行可以吃满 CPU，但 TTS 会互相排队，总时长约等于串行。急着要某一章就单开一个。

---

## 七、目录约定

```
<ROOT>/                          # 解压根
  tts_all/<EP>/partN/*.wav       # 路线 A 的干声
  run_tts_<Ch>.sh                # 路线 A 的 TTS 批处理脚本
  work/<EP>/                     # 路线 A 的中间产物与成片
  rwork/V5_xxx/                  # 路线 B 的沙盒工程
```

成片汇总命名：路线 A `Ch03-E05_阮梅配音_紧凑版.mp4`，路线 B `V11_Ch05-E07_ruanmei_1080p30.mp4`。

交付目录建议 `D:\agent\bio-voice\<章>_<描述>版\`，与已有的 Ch03–Ch06 并列。

---

## 八、交付前最后一问

同一章可能收到**多个包、同一集号不同稿子**（Ch10 就是这样：六集版 E01 是 8 段/83.5 s，七集版 E01 是 15 段/129 s）。

两个包都做完时，不要默认它们是同一套东西。对照 `script.json` 的 `segments` 数量与 `timeline.json` 的 `totalSec` 确认差异，再向用户说明「哪套更新、建议交付哪套」，而不是假设后到的就是新的。

---

## 九、新体系：`study-video-studio`（2026-12 起）

新一代云端包改叫 `StudyVideoStudio_<Pack>_CloudBundle`，工具链落在本机
`D:\agent\study-video-studio\`，**不再是** `pipelines\bio-video-voice\`，也不再需要建沙盒。

### 9.1 先做差异比对，别急着重拷

新包往往只是「完整底座 + 一集新增」。必做：

```python
# 逐文件 MD5 比对 <包>/remotion 与 D:\agent\study-video-studio\engine
```

实测 Ch01-E01 这个包：**218 文件完全相同、3 个仅新包有、2 个内容不同**。
所以**不要覆盖整个 engine**，只增量合并：

| 只拷这些 | 说明 |
|---|---|
| `<包>/remotion/src/episodes/<EpId>/` | 本集 Episode.tsx + timeline.json |
| `<包>/remotion/domain_rules.json` | 学科包定义（谐音表/允许缩写） |
| `<包>/workspace/<ChXX>/` | 文稿、时间轴、知识库 |
| `<包>/workspace/CHAPTER_INDEX.md`、`pipeline_state.json` | 章索引与状态 |

**`src/Root.tsx` 绝对不要直接覆盖**——它会让本机的 Demo 集消失。
它带 `AUTO-GENERATED BY scripts/gen_root.py` 头，正确做法是拷完剧集后跑：

```bash
python scripts\gen_root.py
# {"ok": true, "registered": ["Bio-Demo-E01","Ch01-E01","Math-Demo-E01","Psych-Demo-E01"], "count": 4}
```

### 9.2 tsc 是硬门槛

```bash
npx tsc --noEmit     # 必须退出码 0 才往下走
```

`npx` 会往 stderr 打 `UNDICI-EHPA ... experimental` 警告，**那不是错误**，看退出码就行。

### 9.3 出片：必须给子进程一个可写的 TEMP

这是本包最容易卡住的地方。本机 `C:\Users\<user>\AppData\Local\Temp` 对进程是只读的：

- Python 侧 `tempfile.gettempdir()` 会**自动降级**到 `D:\agent`，所以看起来没事；
- 但 **Node 的 puppeteer 写死用 `LOCALAPPDATA\Temp`**，直接崩：

```
Error: EPERM: operation not permitted, mkdtemp
  'C:\Users\Mechrevo\AppData\Local\Temp\puppeteer_dev_chrome_profile-XXXXXX'
```

**修法**：跑脚本前设 TEMP/TMP 到一个短路径可写目录（必须是 `D:\` 下，别用中文路径）：

```powershell
$env:TEMP="D:\agent\tmp\rtemp"; $env:TMP="D:\agent\tmp\rtemp"
```

改完 `npx remotion render` 一次过，2790 帧渲染约 10 分钟。

### 9.4 两步走，别一上来就 rerender

先 `--render-mode audio-only` 只跑配音（失败也只浪费几分钟），确认干声齐了再 rerender：

```bash
python scripts\local_gsv_finalize.py --episode Ch01-E01 --preset ruanmei --speed 1.08 --render-mode audio-only
python scripts\local_gsv_finalize.py --episode Ch01-E01 --preset ruanmei --speed 1.08 --render-mode rerender
```

`audio-only` 阶段会打印 `[GSV 1/9] S01 命中缓存，跳过重算`——**重跑是安全的**，已合成的干声会复用。

### 9.5 时间轴有两份，别被 112s 骗了

| 文件 | 谁更新 | 渲染用哪份 |
|---|---|---|
| `engine\src\episodes\<EpId>\timeline.json` | `sync_audio_and_mix` **自动回写**（112s → 93s） | ✅ 这份 |
| `workspace\<ChXX>\<EpId>\02_导演与时间轴\timeline.json` | **不会自动回写**，保持云端原值 | ❌ 只作存档 |

所以成片 93 秒、workspace 里写着 112 秒，**这不是 bug**，但会让你误判"少了 19 秒"。
要统一就手动 `copy2` 过去，并先备份成 `timeline.json.cloud_original`。

同理 `hasAudioTrack` 在 engine 那份会变 `true`，workspace 那份仍是 `false`——它只是标记位，不影响渲染。

### 9.6 质检数据（Ch01-E01 实测）

| 项 | 值 | 判定 |
|---|---|---|
| 尺寸 | 1920×1080 @ 30fps | ✅ |
| 帧数 | 2790 | ✅ 2790÷30 = 93.000s 完全相等 |
| 时长 | 93.000000 s | ✅ |
| 音轨 | AAC 48kHz 立体声 | ✅ |
| 响度 | **−16.0 LUFS**，LRA 2.8 LU | ✅ 踩中 −16±1.5 |
| 码率 | 21.6 Mbps | 偏高（CRF18 无损级），要发网可压 |
| 体积 | 239 MB / 93s | — |
| 干声 | 9 段共 84.30s | ✅ 句间留白合计约 8.7s |
| 字幕 | 9 条，0.000→92.475s 连续无缝 | ✅ |

### 9.7 别用静帧拼图判断"画面卡住"

我这次差点误判：把 5 张相隔 25 秒的帧 `hstack` 成一条，看到第 2 格字幕没变就以为静止。
实际 **S02 本身就持续 10.5 秒**（21 拍 × 0.5s），字幕当然不变。

正确做法是**密集取同一镜内的帧比字节/MD5**：

```python
# 13s→22s 每秒一帧，每帧 MD5 都不同 = 画面在动
```

单镜头超过 10 秒是这套片子的常态（讲解一个概念时字幕长时间停留），不是缺陷。

### 9.8 一句话流程

```powershell
# 1 增量合并（只拷剧集 + workspace，Root.tsx 用 gen_root 重生成）
# 2 npx tsc --noEmit 必须退出码 0
$env:TEMP="D:\agent\tmp\rtemp"; $env:TMP="D:\agent\tmp\rtemp"
# 3 audio-only → 4 rerender → 5 ffprobe + ebur128 质检
```

### 9.9 「终版全套同步包」的变体（2026-12 Ch10）

后续包可能只带 `remotion/src` + `workspace`，**没有** `domain_rules.json`、没有 `theme.ts`/`stage/`。
这叫「同步包」，语义是**只同步剧集内容**，底座用本机现成的：

| 包里有 | 包里有 | 处理 |
|---|---|---|
| `remotion/src/episodes/*` | ✅ 必拷 | 剧集 |
| `workspace/<ChXX>/*` | ✅ 必拷 | 文稿、storyboard、contact_sheets |
| `remotion/src/Root.tsx` | ⚠️ **不拷** | 跑 `gen_root.py` 重生成，否则丢掉本机原有集 |
| `CH10/run_ch10_local_finalize.ps1` | ⚠️ 参考即可 | 它写的「解压覆盖」会冲掉 Root.tsx，**别照做** |

包里自带的 `run_*.ps1` 还会用 `C:\Users\...\Programs\nodejs\node.exe`（可能不存在），
以及 `--videos engine\out`（实际成片在 `workspace\<Ch>\<Ep>\04_成片交付\`）。**参数要自己改。**

### 9.10 批量多集：分集跑，别串成一个大命令

Ch10 三集（11+14+9=34 句 / 11280 帧）实测：

| 阶段 | 单集耗时 |
|---|---|
| audio-only | 2–4 min（首集慢，后续集角色已驻留） |
| rerender | 3570 帧 ≈ 10 min；4950 帧 ≈ 13 min |

**分集调用**比一次性三集好处多：中途挂了不用全重跑，`vo_raw` 缓存按集独立，
且能及时看到每集的时间轴回写结果。全部跑完约 **75 分钟**。

配音先全跑完再渲染，还是逐集「配音+渲染」交替？**后者更稳**——渲染时 CPU 满载，
TTS 请求会排队，交替能避免长时间空转。

### 9.11 别把「镜头内元素逐拍淡入」误判成空白

Ch10-E01 的 S05 是 `carryOver: true` + `cam: zoom-out`，画面内容偏上、下半留白，
我一度以为渲染出错。实际它是**按 3 个 cue 逐拍淡入标签**（`50S 大亚基 / 5S+23S rRNA / 34 种蛋白`）。

判断方法：**沿时间轴连续取 5–6 帧看演变**，不要只抽 2 帧下结论。
真缺陷的特征是「多帧完全相同」；设计如此的特征是「每帧都在加东西」。

