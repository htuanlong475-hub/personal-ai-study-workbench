# Track 2 · 外部优质视频合集直连建课 (`external-video`)

> 适用场景：资料本身已经是高质量视频课程（如 3Blue1Brown、公开高校课程合集、本地多集教学 MP4），无需重写成动画或纯文本长讲义，直接 3 秒挂入 Obsidian 驾驶舱播放器，按需加时间轴字幕。

## 一、云端 AI 交付格式

如果你没有直接读写用户本地盘权限，请按以下任一格式交还给用户（`pipeline/receive.mjs` 可直接识别 `manifest.json` 并自动触发本机导入）：

### 格式 1：多文件块里的 `manifest.json`（若打 `.zip` 推荐放包根目录）
```json
{
  "route": "external-video",
  "course": "linear-algebra-3b1b",
  "title": "线性代数的本质（3Blue1Brown）",
  "source_url": "https://www.bilibili.com/video/BV1ys411472E",
  "kind": "knowledge",
  "accent": "rose",
  "online": true,
  "pages": "all",
  "transcribe": false
}
```

### 格式 2：直接给用户可粘贴/执行的 1 行命令（或在 Obsidian 驾驶舱「📥 导入 → 外部视频直连」粘贴链接）
```bash
node study-vault/_scripts/import_external_video.mjs --course "<course-id>" --title "<课程名称>" --source "<B站或YouTube链接或本地MP4目录>" --online --kind knowledge --accent rose
```

- `--online`：3 秒免下载直连模式，占 0 硬盘空间，Obsidian 桌面端原生嵌入并同步进度。
- 去掉 `--online` 且加 `--transcribe`：本机下载高清 MP4 并用离线 `faster-whisper` 生成可点击 `[MM:SS]` 字幕（`--pages 1-3` 可指定集数）。
