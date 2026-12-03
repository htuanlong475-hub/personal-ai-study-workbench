# Track 3 · 纯文本课程与原子概念卡规范 (`text-and-concepts`)

> 适用场景：教材章节、论文精读、PPT/DOCX/EPUB、网页长文、编程实操、知识体系整理。
> 合并原 `study-text-lesson` 与 `knowledge-pipeline` 精华：**内部可用 FRA 切片防幻觉，对外成稿保持 `≤5,500` 字低阻力书页 + 仅在必要时建原子概念卡**。

---

## 一、生产四步法

1. **Step 1 · 内部防幻觉切片（隐形脚手架，绝不输出到成品里）**
   - 面对高密度教材/论文，先在内部把原句切成三类校验：
     - `F`（事实/术语/个案）：不要把单一病例直接升级成普遍规律。
     - `R`（因果/机制/正负关系）：理顺谁驱动谁。
     - `A`（动作/阈值/排错步骤）：只能从原文动作或严谨推导得出。
   - **成稿时必须彻底抹除 `F｜`/`R｜`/`A｜` 标签**，不得写进任何 `.md` 输出文件。
2. **Step 2 · 课程切分与总览 `00_课程总览.md`**
   - 按单一核心命题拆为 `4–10` 课；超长原始附表/整段长代码统一存入 `01_Courses/<course>/_参考/` 并链接，绝不塞爆单课。
   - `00_课程总览.md` YAML 必填：`type: course`, `course`, `title`, `modality: text`, `kind: knowledge | skill`, `accent: teal | amber | blue | rose`, `status: active`, `cssclasses: [study-reading]`。
3. **Step 3 · 写单课讲义（严格套用 `study-vault/_templates/text-lesson.md`）**
   - **5,500 字符硬上限**：含 Frontmatter 与代码全文 `≤ 5,500` 字符（确保 Obsidian 右侧 AI 伴读 6,000 字窗口完整可见）。
   - **正文强制三件套**：
     1. 块级公式 `$$...$$` 下方紧跟「1 句人话总读法 + 关键符号逐项白话释义」；
     2. 新术语/英文缩写首现写 `中文全称（English，简称 XXX）` 或紧跟 6–12 字大白话；
     3. 连续文字不超过 2 段，用表格 / 编号 / Mermaid / ASCII 替代文字墙。
   - **双轨收束二选一**（必须匹配总览的 `kind`）：
     - `kind: knowledge`：`practice_task: ""`，**禁止**写 `> [!tip] 本课最小动手任务`，文末用默认折叠 `> [!note]- 随堂自检`。
     - `kind: skill`：YAML `practice_task` 必填 1 个 5–15 分钟具体任务，文末对应唯一 `> [!tip] 本课最小动手任务`。
4. **Step 4 · 选择性建跨课原子概念卡（`02_Concepts/`）**
   - 看懂的 80% 绝不建卡。**只有当某概念跨越 ≥ 2 课反复出现，或本身极易混淆**时，才输出到 `study-vault/02_Concepts/<domain-slug>.md`：
     - YAML 含 `type: concept`, `concept_id`, `title`, `domain`, `source_course`, `aliases`, `cssclasses: [study-reading]`, `tags: [study/concept]`；
     - 正文精简结构：`> [!abstract] 一句话抓核心` → `## 🔬 人话与专业双栏理解` → `## 🧩 关键边界` → `> [!warning] 极易混淆 / 踩坑` → `## 🔗 关联概念` (`[[...]]`) → `## 📝 我的笔记与反例`；
     - 在对应讲义中用 `[[<domain-slug>]]` 自然链过去，保持单一真源。

---

## 二、自检清单（交付前必核）

- [ ] 全文含 YAML 是否 `≤ 5,500` 字符？
- [ ] 是否包含 `cssclasses: [study-reading]`、`> [!abstract]`、`## 📝 学习笔记`、`## 🤖 AI 伴读与随堂自测记录`？
- [ ] `knowledge` 课是否已清零 `practice_task` 且自检题全部使用默认折叠 `> [!note]-`？
- [ ] 全篇是否已彻底清理 `F｜`/`R｜`/`A｜` 等内部标签？
- [ ] 如在有 Node 的环境运行，执行 `node study-vault/_scripts/validate_text_course.mjs study-vault/01_Courses/<course>` 输出 `errors=0`。
