# GSV HTTP 接口参考

服务端是本机 `27-local.py`（9890）或 `26-multi.py`（9882），两者接口一致。

所有端点都绑在 `127.0.0.1`，**不要走代理**——某些代理软件会劫持本地回环。

---

## GET /health

探活。耗时约 0.002 秒，随便调。

**响应 200**

```json
{
  "ok": true,
  "presets": ["acheron", "azurlane", "bailu", "...", "tingyun"],
  "current": "kafka",
  "switches": 12,
  "device": "cpu",
  "uptime_s": 3600,
  "mode": "local"
}
```

| 字段 | 说明 |
|---|---|
| `ok` | 服务就绪。**`false` 表示模型还在加载**，此时别发合成请求 |
| `presets` | 可用角色 slug 列表 |
| `current` | 当前驻留在内存的角色 |
| `switches` | 累计热切换次数 |
| `device` | `cpu` 或 `cuda` |
| `uptime_s` | 运行秒数 |

`26-multi.py` 不返回 `mode` / `switches` / `uptime_s`，其余相同。

---

## GET /presets

角色详情。

**响应 200**

```json
{
  "kafka": {
    "label": "卡芙卡（崩坏：星穹铁道·ProPlus）",
    "version": "v2ProPlus",
    "prompt_text": "命运的丝线早已织好"
  },
  "ruanmei": {
    "label": "阮•梅（崩坏：星穹铁道）",
    "version": "v2",
    "prompt_text": "[中立]开拓者，你今天来得比平时早"
  }
}
```

`prompt_text` 被截断到 40 字符，只作展示用。

---

## POST /say

合成一句，返回 wav 二进制。

**请求**

```http
POST /say HTTP/1.1
Content-Type: application/json

{"text": "命运的丝线早已织好。", "preset": "kafka", "speed": 1.0, "seed": 42}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `text` | string | 是 | 合成文本，空串返回 400 |
| `preset` | string | 否 | 角色 slug，省略则用当前或默认 |
| `speed` | float | 否 | 语速倍率，默认 1.0 |
| `seed` | int | 否 | 随机种子。**只有 `27-local.py` 支持** |

也支持 GET + query：

```
GET /say?text=你好&preset=kafka&speed=1.2
```

**响应 200**

```
Content-Type: audio/wav
Content-Length: 153644
X-Sample-Rate: 32000
X-Duration: 2.40
X-Elapsed: 11.20
X-Load: 3.10
X-Preset: kafka
```

| 头 | 说明 |
|---|---|
| `X-Duration` | 音频时长（秒） |
| `X-Elapsed` | **纯推理**耗时（秒） |
| `X-Load` | 切换角色耗时（秒）。同角色连续请求为 0 |
| `X-Preset` | 实际使用的角色 |

body 是完整 wav（44 字节 RIFF 头 + PCM 数据）。

**响应 400** —— 文本为空

```json
{"error": "text is required"}
```

**响应 404** —— 角色不存在

```json
{
  "error": "未知角色: kafuka",
  "presets": ["acheron", "...", "tingyun"]
}
```

返回里带完整可用清单，直接照着改。

**响应 500** —— 推理出错

```json
{"error": "RuntimeError: 具体的异常信息"}
```

---

## POST /batch

一次提交多句，服务端串行跑完。**只有 `27-local.py` 有。**

**请求**

```json
{
  "items": [
    {"text": "第一句。", "preset": "kafka"},
    {"text": "第二句。", "preset": "kafka"},
    {"text": "第三句。", "preset": "himeko", "speed": 1.1}
  ],
  "outdir": "D:/out/batch"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `items` | 是 | 非空数组 |
| `outdir` | 否 | 给了就落盘成 `000_<preset>.wav`；不给就 base64 塞进返回 |

**响应 200**

```json
{
  "ok": true,
  "count": 3,
  "total_elapsed_s": 19.1,
  "results": [
    {
      "index": 0, "ok": true, "preset": "kafka",
      "bytes": 67884, "sample_rate": 32000,
      "duration_s": 1.06, "elapsed_s": 3.54, "load_s": 0,
      "file": "D:\\out\\batch\\000_kafka.wav"
    },
    {"index": 1, "ok": true, "...": "..."},
    {"index": 2, "ok": true, "preset": "himeko", "...": "..."}
  ]
}
```

单条失败不影响其他条，`results[i].ok` 会是 `false` 并带 `error`。

**不给 outdir 时**：

```json
{"index": 0, "ok": true, "wav_base64": "UklGRi...", "...": "..."}
```

`bytes` 比落盘文件小 44 字节——那是 wav 头，base64 里是含头的完整文件。

---

## POST /reload

重读 `presets.json`，加了新角色不用重启进程。**只有 `27-local.py` 有。**

```json
{"ok": true, "presets": ["acheron", "...", "新角色"]}
```

注意：只重新读配置，**不会预加载权重**。新角色第一次合成时会正常加载。

---

## 并发行为

服务端是 `ThreadingHTTPServer` + 单个 `TTS` 实例 + 一把 `threading.Lock`。

**所有合成请求严格串行。** 实测 3 个并发：

| 请求 | 耗时 |
|---|---|
| 1 | 4.5 s |
| 2 | 9.6 s |
| 3 | 14.3 s |

总墙钟 14.3 秒 ≈ 串行三次。**并发不省时间**，只是把排队从队列挪到锁上，还多一层超时风险。

`/health` 不加锁，任意并发都是 0.002 秒。

---

## 错误码汇总

| 码 | 含义 | 处理 |
|---|---|---|
| 200 | 成功 | — |
| 400 | 文本为空 / body 不是合法 JSON | 检查请求体 |
| 404 | 角色不存在 / 路径不存在 | 查 `/presets` |
| 500 | 推理异常 | 把 `error` 转告用户 |
| 503 | 模型未就绪 | 等 30–60 秒重试 |

---

## 客户端示例

### Python（标准库，零依赖）

```python
import json, urllib.request

def say(text, preset="ruanmei", out="out.wav", base="http://127.0.0.1:9882"):
    op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    req = urllib.request.Request(
        base + "/say",
        data=json.dumps({"text": text, "preset": preset}).encode("utf-8"),
    )
    req.add_header("Content-Type", "application/json")
    with op.open(req, timeout=300) as r:      # 300 秒，别用默认
        open(out, "wb").write(r.read())
```

### Node.js

```js
const r = await fetch("http://127.0.0.1:9882/say", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ text: "你好", preset: "kafka" }),
  signal: AbortSignal.timeout(300_000),
});
require("fs").writeFileSync("out.wav", Buffer.from(await r.arrayBuffer()));
```

注意 Node 18+ 的 `fetch` 默认可能走系统代理，本地请求要确认没被劫持。

### curl

```bash
curl -s --noproxy "*" --max-time 300 \
  -X POST http://127.0.0.1:9882/say \
  -H "Content-Type: application/json" \
  -d '{"text":"你好","preset":"kafka"}' -o out.wav
```

**`--noproxy "*"` 最好加上**，否则代理软件可能把 127.0.0.1 也拦了。

### PowerShell

引号嵌套容易出错，**建议把 body 写文件再传**：

```powershell
'{"text":"你好","preset":"kafka"}' | Set-Content -Encoding UTF8 body.json
curl.exe -s --noproxy "*" --max-time 300 -X POST http://127.0.0.1:9882/say `
  -H "Content-Type: application/json" --data-binary "@body.json" -o out.wav
```

单引号包 JSON、双引号包外层是不行的——PowerShell 会把内层双引号吃掉，服务端收到非法 JSON 返回 400。这个坑实测踩过。
