---
type: lesson
course: ccn-8week-roadmap
lesson_id: L02
title: Python生存底盘与真实数据三张诊断图
modality: text
status: todo
stage: 1
source_path: "d:/agent/零基础计算认知通关地图.md"
last_studied:
blindspots: []
practice_task: "把本课 60 行诊断脚本里的列名替换成你从 osf.io/tjuxc/ 看到的真实列名，在 Jupyter 跑出 3 张诊断图（4 条件概览、反转前后双轨曲线、快慢 RT 正确率验货）"
practice_done: false
cssclasses:
  - study-reading
tags:
  - study/text
  - course/ccn-8week-roadmap
---

# L02 · Python 生存底盘与真实数据三张诊断图

> 上一课：[[L01_生科人的降维优势与四把数学瑞士军刀]] ｜ 返回 [[00_课程总览]] ｜ 下一课：[[L03_强化学习RPE与非对称学习率手搓虚拟小人]]

> [!abstract] 本课 30 秒导读
> - **本课解决什么**：用**最少的代码语法**把 `McCoy & Lawson (2025)` 240 人的真实原始 CSV 读进电脑，做出未来论文 **Figure 1 雏形**——同时完成对审稿雷区 1（“不限时 self-paced 任务的 RT 到底能不能用 DDM？”）的无模型前置验货。
> - **执行铁律**：千万别花两个月刷 100 集 Python 基础网课！学完本课的 4 样生存技能，就已经够覆盖 95% 的科研探索场景。

---

## §2.1 只学这 4 样生存技能 + 坚决不学清单

| ✅ 必学 4 样生存技能（够用 95% 场景） | 核心动作 | ❌ 坚决不学清单（统统跳过！） |
|---|---|---|
| **1. 基础语法骨架** | 变量、列表 `[]`、字典 `{}`、`for` 循环、`def` 函数 | 面向对象继承 / 多态 / 装饰器 |
| **2. `Pandas` 三板斧** | `pd.read_csv()` 读表、条件筛选、`.groupby().agg()` 分组统计 | 网页爬虫、前端 / 后端框架 |
| **3. `NumPy` 向量直觉** | 一维数组加减乘除、随机数 `default_rng()`、分位数 `np.quantile` | LeetCode 算法刷题（红黑树 / 动态规划） |
| **4. `Matplotlib / Seaborn` 画图** | 折线图、直方图 / 核密度图（KDE）、箱线图 / 散点图 | 手推矩阵求逆与底层线性代数实现 |

---

## §2.2 数据预处理红线：为什么要卡 `150 ms` 和 `4000 ms`？

拿到真人按键数据，**绝对不能直接求均值或直接塞进模型**。反应时（RT）数据天然带着两类“生物垃圾污染”：

1. **极短反应时（如 `RT < 150 ms`）**：人类光信号从视网膜传到视觉皮层再发指令让手指肌肉收缩，纯生理硬件极限就在 ~150 ms 左右。低于 150 ms 的按键，大脑压根没来得及看清刺激，属于**盲目抢答 / 误触连击**。
2. **极长反应时（如 `RT > 4000 ms`）**：被试大概率在喝水、走神、回微信或发呆，属于**注意力脱落（Lapse）**，不再反映正常的证据累积过程。
3. **为什么汇总 RT 必须看中位数 / 分位数（10% / 50% / 90%），而不只看平均值？**
   因为真人 RT 是典型的**左陡右缓正偏态分布**（右侧有一条长长的慢反应尾巴），只要有 3 个 6 秒钟的走神试次，就能把整组平均值严重向右拉偏；而中位数和分位数抗干扰极强，且后面做 DDM 检验正是指望 10% / 50% / 90% 分位形态！

---

## §2.3 实战脚本模板：60 行跑出论文 Figure 1 雏形（3 张诊断图）

> [!warning] 运行前先做 1 处对齐
> 把代码最顶部的 `COL_*` 列名配置替换成你在 L01 肉眼看到的真实 CSV 列名（以及你的本地文件路径 `DATA_PATH`），直接粘进 Jupyter Notebook 即可运行。

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# ========== 1. 配置区：按你 L01 查到的真实列名修改 ==========
DATA_PATH   = "mccoy_lawson_2025.csv"  # 替换成你的实际 CSV 路径
COL_SUB     = "subject_id"             # 被试 ID
COL_COND    = "condition"              # 4 种条件：LVLN / LVHN / HVLN / HVHN
COL_TRIAL   = "trial"                  # 试次编号
COL_CORRECT = "is_optimal"             # 是否选了当前高胜率选项 (1=对, 0=错)
COL_RT      = "rt_ms"                  # 反应时（若原表是秒，下方阈值改成 0.15 和 4.0）
COL_REV_REL = "trials_from_reversal"   # 距最近一次规则反转的相对试次（-5 ~ +15）

# ========== 2. Pandas 三板斧：读表 → 截断清洗 → 分组汇总 ==========
df = pd.read_csv(DATA_PATH)
n_raw = len(df)

# 剔除生理不可能的误触 (<150 ms) 与走神长尾 (>4000 ms)
df_clean = df[(df[COL_RT] >= 150) & (df[COL_RT] <= 4000)].copy()
print(f"原始试次: {n_raw} | 清洗后保留: {len(df_clean)} ({len(df_clean)/n_raw:.1%})")

# 按“每个被试 × 每个条件”先算个体指标（千万别把240人混一起直接求平均！）
sub_summary = (
    df_clean.groupby([COL_SUB, COL_COND], as_index=False)
    .agg(
        acc=(COL_CORRECT, "mean"),
        rt_med=(COL_RT, "median"),
        rt_q10=(COL_RT, lambda x: np.quantile(x, 0.10)),
        rt_q90=(COL_RT, lambda x: np.quantile(x, 0.90)),
    )
)

# ========== 3. 画 3 张核心诊断图 ==========
fig, axes = plt.subplots(1, 3, figsize=(15, 4.5))

# 图 A：4 种条件（LVLN / LVHN / HVLN / HVHN）的中位 RT 分布
sns.violinplot(data=sub_summary, x=COL_COND, y="rt_med", ax=axes[0], inner="quartile")
axes[0].set_title("Fig A: Median RT by 2x2 Condition")
axes[0].set_ylabel("Median RT (ms)")

# 图 B：规则反转前后 (-5 到 +15 试次) 的正确率与中位 RT 双轨曲线
if COL_REV_REL in df_clean.columns:
    rev_win = df_clean[df_clean[COL_REV_REL].between(-5, 15)]
    rev_curve = rev_win.groupby(COL_REV_REL, as_index=False).agg(
        acc=(COL_CORRECT, "mean"), rt_med=(COL_RT, "median")
    )
    axes[1].plot(rev_curve[COL_REV_REL], rev_curve["acc"], "o-", color="#2b7a78", label="Accuracy")
    ax1_r = axes[1].twinx()
    ax1_r.plot(rev_curve[COL_REV_REL], rev_curve["rt_med"], "s--", color="#d4954a", label="Median RT")
    axes[1].axvline(0, color="red", ls=":", lw=1.2)
    axes[1].set_title("Fig B: Reversal Lock (Acc vs RT)")
    axes[1].set_xlabel("Trials from Reversal")
    axes[1].set_ylabel("Accuracy", color="#2b7a78")
    ax1_r.set_ylabel("Median RT (ms)", color="#d4954a")

# 图 C：按被试内 RT 五等分箱，检验“难度-反应时耦合”（审稿雷区 1 验货！）
df_clean["rt_bin"] = df_clean.groupby(COL_SUB)[COL_RT].transform(
    lambda s: pd.qcut(s, q=5, labels=["Q1(最快)", "Q2", "Q3", "Q4", "Q5(最慢)"])
)
caf = df_clean.groupby("rt_bin", observed=False)[COL_CORRECT].mean()
axes[2].plot(caf.index.astype(str), caf.values, "D-", color="#5c88d6", lw=2)
axes[2].set_title("Fig C: Conditional Accuracy by RT Bin")
axes[2].set_ylabel("Accuracy")
axes[2].set_ylim(0.4, 1.0)

plt.tight_layout()
plt.show()
```

> [!tip] 怎么看图 B 和图 C 的“验货结果”？
> - 如果 **图 B** 里，规则刚反转的瞬间（`trials_from_reversal = 0 ~ +3`），大家正确率骤降的同时 **RT 明显往上拱出一个小山包**——恭喜！这铁证如山地说明，这个不限时（self-paced）任务里的反应时**真实携带了认知冲突和决策难度信息**，绝非乱按！这就是后续引入 DDM 的最大合法性基石。

---

## 📝 Week 1–2 过关自检题

> [!note]- 参考思路（合上电脑先自己脱稿答完 3 题再点开核对）
> **1. 为什么数据预处理时既要剔除 `RT > 4000 ms`，又要检查 `RT < 150 ms`？各自代表什么生物污染？**
> - `< 150 ms` 突破人类视觉感知 + 运动执行的生理耗时下限，属于未看清刺激的盲目抢答或误触；`> 4000 ms` 属于走神、注意力中断（Lapse），混入不属于决策过程的额外时间。
>
> **2. 面对 240 人 × 540 试次表格，算“每个人在 4 种条件下各自的中位 RT”该按哪些列 `groupby`？为什么常看中位数/分位数而不只看均值？**
> - 先按 `["subject_id", "condition"]` 分组，再对 RT 求 `median` 或 `quantile`（绝不能把 240 人直接混成一大锅，否则丢失个体结构）。因为 RT 是强烈右偏态分布，极端慢试次会严重拉高均值，而中位数和 10%/50%/90% 分位能稳健刻画偏态形态。
>
> **3. 如果发现“规则刚反转后的前 3 个试次，大家正确率暴跌且反应时明显变长”，用 DDM 直觉怎么解释？**
> - 反转瞬间，大脑还拿着旧经验觉得原选项更好，紧接着连续收到负反馈，两选项的主观估值迅速逼近（$|Q_A - Q_B| \approx 0$）。在 DDM 里，这意味着推向边界的**漂移率 $|v_{\text{drift}}|$ 瞬间跌近于 0**，证据累积器只能在桥中间被噪音吹得左右晃荡，所以撞线耗时变长、且接近一半概率撞错边！

- 我的诊断图观察记录（异常比例、反转瞬间 RT 是否飙高）：
  - 

---

## 🤖 AI 伴读与随堂自测记录

> 运行脚本遇到列名报错或缺失值，直接把报错贴给右侧 AI 助教排查；完成后点右侧 `🏁 本课收尾`。
