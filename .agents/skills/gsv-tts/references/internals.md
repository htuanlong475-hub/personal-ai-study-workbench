# 底层原理与排错

只在需要改参数、加角色、或排查推理问题时看。

---

## 环境准备（顺序不能变）

```python
import sys, os
sys.path.insert(0, r"D:\agent\GPT-SoVITS\agent-kit")
import _env

_env.prepare_env()          # ① 设 NLTK_DATA / HF_HOME 等环境变量
_env.ensure_sys_path()      # ② 加仓库路径
_env.patch_transformers()   # ③ 绕过 torch<2.6 的 CVE 检查

SRC = _env.SRC
sys.path.insert(0, SRC)
sys.path.insert(0, os.path.join(SRC, "GPT_SoVITS"))
os.chdir(SRC)               # ④ 相对路径模型加载依赖这个
```

**`patch_transformers()` 必须在 `import transformers` 之前调用。**

新版 transformers 有个 `check_torch_load_is_safe`，检查到 torch < 2.6 直接拒绝加载：

```
ValueError: Due to a serious vulnerability issue in `torch.load`,
require users to upgrade torch to at least v2.6
```

本机 torch 2.4.x，不 patch 就加载不了 BERT。`_env.patch_transformers()` 把这个检查替换成空函数。

`os.chdir(SRC)` 也不能省——模型加载器内部用了相对路径 `GPT_SoVITS/pretrained_models/...`，不在仓库根目录就找不到。

---

## 进程内调用

```python
from GPT_SoVITS.TTS_infer_pack.TTS import TTS, TTS_Config
import soundfile as sf

cfg = _env.load_presets()                       # 读 presets.json
p = cfg["presets"]["kafka"]

c = TTS_Config(os.path.join(SRC, "GPT_SoVITS", "configs", "tts_infer.yaml"))
c.device, c.is_half = "cpu", False              # is_half 只能在 CUDA 上开
c.version = p["version"]                        # "v2" 或 "v2ProPlus"
c.t2s_weights_path = _env.resolve(p["gpt"])
c.vits_weights_path = _env.resolve(p["sovits"])

tts = TTS(c)                                    # ← 只加载这一次
tts.configs.save_configs = lambda *a, **k: None # 禁止写回 yaml

req = {
    "text": "要合成的话。",
    "text_lang": "zh",
    "ref_audio_path": _env.resolve(p["ref_audio"]),
    "prompt_text": p.get("prompt_text", ""),
    "prompt_lang": "zh",
    "top_k": 15,
    "top_p": 1,
    "temperature": 1.0,
    "text_split_method": "cut5",
    "batch_size": 1,
    "speed_factor": 1.0,
    "parallel_infer": False,
    "repetition_penalty": 1.35,
    "seed": 42,
}
for sr, audio in tts.run(req):
    sf.write("out.wav", audio, sr)
```

`tts.run()` 是生成器，正常只 yield 一次。`audio` 是 `np.int16` 数组。

**`save_configs` 必须禁用**，否则每次换角色都会改写 `GPT_SoVITS/configs/tts_infer.yaml`，跑多了文件就脏了。

---

## 热切换：顺序绝对重要

```python
def switch(tts, slug, cfg):
    p = cfg["presets"][slug]
    tts.init_vits_weights(_env.resolve(p["sovits"]))   # ① 先
    tts.init_t2s_weights(_env.resolve(p["gpt"]))       # ② 后
    tts.set_ref_audio(_env.resolve(p["ref_audio"]))    # ③ 最后
```

**为什么不能反：**

`init_vits_weights()` 会顺带重写 `configs.version`（从 SoVITS ckpt 里读出是 v2 还是 v2ProPlus）。而 `init_t2s_weights()` 要用这个 version 去算 `mute_emb_sim_matrix`——v2 和 v2ProPlus 的 mute token 索引不一样。

顺序反了，会拿旧 version 算新权重的 mute embedding，**出来的声音是坏的**（不是报错，是音质/发音异常，很难排查）。

只在 v2 ↔ v2ProPlus 之间来回切才会中招，同架构切没事——所以特别容易漏测。

---

## prompt_cache 的坑

`tts.run()` 第 1278 行会**无条件**读：

```python
ref_audio_path != self.prompt_cache["ref_audio_path"]
```

所以**绝不能**这样写：

```python
tts.set_ref_audio(ref)
tts.prompt_cache = {}        # ← KeyError: 'ref_audio_path'
```

`set_ref_audio()` 内部已经正确维护了三个键：

```python
def set_ref_audio(self, ref_audio_path):
    self._set_prompt_semantic(ref_audio_path)   # prompt_semantic
    self._set_ref_spec(ref_audio_path)          # refer_spec
    self._set_ref_audio_path(ref_audio_path)    # ref_audio_path
```

不需要额外操作。这个坑实测踩过，报错在 `TTS.py:1278`。

---

## 输出格式

`tts.run()` yield 的 `(sr, audio)`：

- `sr` 固定 32000
- `audio` 是 `np.int16`，范围 -32768~32767

`27-local.py` 手工拼 wav 头：

```python
with wave.open(buf, "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes(audio.tobytes())
```

`10-say.py` 用 `soundfile.write()`，两者等价，输出都是单声道 32000Hz 16-bit。

---

## stdout 污染

TTS 内部会往 stdout 打进度数字（`0.372 0.314 3.855 3.499` 这种）。如果脚本要靠 stdout 输出 JSON 给别的程序解析，**必须重定向**：

```python
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()):
    tts = TTS(c)
    for sr, audio in tts.run(req):
        ...
```

不重定向的话，JSON 会被几十行进度输出冲散，解析全部失败。

更彻底的写法是把 stderr 也收掉——tqdm 进度条走 stderr：

```python
with open(os.devnull, "w") as dn, contextlib.redirect_stderr(dn):
    ...
```

---

## 实测性能

CPU：Ryzen 7 8845HS（8 核 16 线程），无独显。

| 场景 | 耗时 |
|---|---|
| `TTS(c)` 首次加载 | 3.5 s |
| 第 1 句推理 | 8.3 s（含编码器预热） |
| 第 2 句推理 | **2.5 s** |
| 换角色 + 推理 | 7.5 s（其中加载 3.3 s） |
| 命令行单次（含进程启动） | **74 s** |

RTF ≈ 3.3–3.8，即生成 1 秒音频要 3.3–3.8 秒。

**第 1 句 8.3 秒、第 2 句 2.5 秒**，差的 5.8 秒是首次推理时的编码器预热。批量的价值在这里。

内存：单个服务约 420–480 MB。23 个角色不同时驻留（全驻留要 20 GB），是热切换。

---

## 两个架构不能混用

GPT-SoVITS 有两条不兼容的权重线：

| 架构 | GPT | SoVITS | 底模 |
|---|---|---|---|
| v2 | ~148 MB | ~81 MB | `s1.ckpt` + `s2G.pth` |
| v2ProPlus | ~148 MB | ~165 MB | `s1v3.ckpt` + `s2Gv2ProPlus.pth` |

`presets.json` 里每个角色有 `version` 字段，必须和权重实际架构一致。填错的表现是加载时报 key 不匹配，或者加载成功但声音完全不对。

判断方法看 SoVITS 文件大小：81 MB 左右是 v2，165 MB 左右是 v2ProPlus。

---

## 加新角色

三步，然后重启服务：

```bash
# 1. 下载权重（ModelScope）
python tools\fetch_ms.py <slug>

# 2. 重建索引（扫描磁盘，不要手写）
python tools\rebuild_ms_index.py

# 3. 重新生成 presets.json
python tools\build_presets.py
```

如果你用 `27-local.py`，加完直接调 `POST /reload` 就行，不用重启进程。

**注意 `fetch_ms.py` 会覆盖 `_ms_extracted.json`**，所以必须用 `rebuild_ms_index.py` 从磁盘重新扫，不能只靠那个索引文件——否则新加角色会把之前的挤掉（这个 bug 实际发生过，一次丢了 5 个角色）。

---

## 常见报错

| 报错 | 原因 | 解决 |
|---|---|---|
| `KeyError: 'ref_audio_path'` | 清了 `prompt_cache` | 别清，见上文 |
| `ValueError: ... torch.load ... upgrade torch to v2.6` | 没 patch transformers | 先 `_env.patch_transformers()` |
| `FileNotFoundError: ...pretrained_models...` | 没 `os.chdir(SRC)` | 切到仓库根目录 |
| `KeyError: 'enc_q...'` 一堆 missing_keys | version 和权重架构不符 | 查 `presets.json` 的 `version` |
| 声音不对但没报错 | 热切换顺序反了 | `init_vits` 必须先于 `init_t2s` |
| 输出被进度条污染 | 没重定向 stdout | `redirect_stdout` |
| `tts_infer.yaml` 被改坏 | 没禁 `save_configs` | 设成空 lambda |

---

## 角色数据来源

| 来源 | 角色 | 许可 |
|---|---|---|
| HuggingFace `WLWolf56/gpt-sovits-model` | 13 个 v2 角色 | 见仓库说明 |
| ModelScope `aihobbyist/GPT-SoVITS_Model_Collection` | 9 个 v2ProPlus 角色（卡芙卡、大黑塔等） | **CC-BY-NC 4.0** |

ModelScope 那批：**禁止商用、禁止二次分发**，署名 红血球AE3803 / 白菜工厂1145号员工。

角色语音版权归米哈游所有。个人使用、学习、二创前自行确认授权范围。

**不要把权重打进任何对外分发的包里。**

那个集合里还有约 48 个星铁角色没装（丹恒、瓦尔特、布洛妮娅、希儿、景元、刃、罗刹、砂金、云璃、椒丘、飞霄、灵砂……），要加按上面三步走。
