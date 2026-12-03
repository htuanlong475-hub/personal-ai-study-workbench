# Pipeline Raw Staging 说明

本目录用于示范「本地 `pipeline/intake.py` 抽取后的清洁纯文本结构」。

- **公开仓库安全策略（见 `.gitignore`）**：默认拦截大体积音视频/电子书二进制文件（`.pdf`, `.pptx`, `.docx`, `.epub`, `.mp4`, `.mp3`, `.wav`, `.zip`），避免误提交受版权保护教材或个人私有音视频。
- **需要让云端 AI 直接从 GitHub 读取某份已清洗讲义时**：仅在确认内容无隐私、无版权风险的前提下，将纯文本 `source.md` 放入本目录并推送；更推荐日常直接把 `intake.py` 生成的 `source.md` 拖拽附带在云端 AI 对话窗口中，同时把 GitHub 仓库链接发给 AI 读取处理规范。

标准抽取命令：
```bash
python pipeline/intake.py "D:\path\to\lecture.pdf"
python pipeline/intake.py "https://www.bilibili.com/video/BV..." --skip-download
```
