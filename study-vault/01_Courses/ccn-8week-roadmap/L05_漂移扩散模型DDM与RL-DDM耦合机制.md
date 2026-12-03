---
type: lesson
course: ccn-8week-roadmap
lesson_id: L05
title: 漂移扩散模型DDM与RL-DDM耦合机制
modality: text
status: todo
stage: 1
source_path: "d:/agent/零基础计算认知通关地图.md"
last_studied:
blindspots: []
practice_task: "在 Jupyter 跑通本课 45 行欧拉-丸山 DDM 游乐场脚本，依次拧大/拧小 v_drift、a、t0、z 四个旋钮，亲眼核对 10%/50%/90% 分位 RT 与正确率的变形指纹"
practice_done: false
cssclasses:
  - study-reading
tags:
  - study/text
  - course/ccn-8week-roadmap
---

# L05 · 漂移扩散模型（DDM）与 RL-DDM 耦合机制

> 上一课：[[L04_极大似然估计MLE与层级贝叶斯收缩直觉]] ｜ 返回 [[00_课程总览]] ｜ 下一课：[[L06_顶刊防弹衣三大验证法宝与HSSM工具箱入门]]

> [!abstract] 本课 30 秒导读
> - **本课解决什么**：吃透本课题甩开纯选择论文的核心武器——**公式 3（漂移扩散模型 DDM）** 与 **公式 4（RL-DDM 耦合桥梁）**，让你练就一眼看穿“没看懂（低 $v_{\text{drift}}$）vs 太胆小（高 $a$）vs 纯手慢（高 $t_0$）”的 RT 分布火眼金睛。
> - **⚠️ 防混淆预防针**：DDM 的漂移率统一写作 $v_{\text{drift}}$，区别于 L07 中 VKF 的环境波动率 $v_{\text{vol},t}$！

---

## §5.1 公式 3：漂移扩散模型（DDM）——大脑拍板前的“风中竞速”

### ① 生活与生物学直觉
想象你站在一条窄桥中间，桥的**左终点线写着“选 B”**，**右终点线写着“选 A”**：
- 看到屏幕两个图形后，大脑把感官和记忆转化为“支持 A 还是 B”的神经电信号（类比神经元膜电位不断累加突触输入）。
- 你的脚步一方面受一股**定向推力**（记忆里 A 更好，就有向右吹的稳定推力），另一方面被脑内随机放电噪音吹得**左摇右晃**（布朗运动/扩散）。
- **脚一碰到左线或右线，大脑立刻拍板触发按键！**
  - 撞上了哪条线 = **选择（Choice）**；
  - 迈步到撞线耗时 + 眼睛看图和手指按下去的纯硬件耗时 = **反应时（RT）**！

### ② 清爽公式（Wiener 漂移扩散过程 + WFPT）
证据累积器 $X(\tau)$ 随毫秒时间 $\tau$ 演化：
$$dX(\tau) = v_{\text{drift}} \cdot d\tau + s \cdot dW(\tau), \quad X(0) = z \cdot a$$
当 $X(\tau)$ 首次撞到上边界 $a$（选 A）或下边界 $0$（选 B）时停止，观测到的联合数据（选择 + 反应时）服从**维纳首次通过时间分布（Wiener First Passage Time，简称 WFPT）**：
$$(c_t, RT_t) \sim \text{WFPT}(a,\; z,\; v_{\text{drift}},\; t_0)$$

### ③ 逐符号翻译成人话
- $v_{\text{drift}}$：**漂移率（Drift Rate）**——风向与推力。正数推向 A，负数推向 B；绝对值 $|v_{\text{drift}}|$ 越大，信噪比越高、越胸有成竹。
- $a > 0$：**决策边界间距（Boundary Separation / Threshold）**——两条终点线的距离，代表**谨慎度**。
- $z \in (0,1)$：**相对起始偏置（Starting Point Bias）**——开局站正中央（$0.5$）还是天生偏心某一边（也可刻画“顺手连按上一轮键”的惯性）。
- $t_0 > 0$：**非决策时间（Non-decision Time）**——纯硬件延迟（视网膜感知编码 + 手指肌肉运动执行，约 $0.15 \sim 0.35\text{ s}$）。
- $s$：**扩散噪声标尺**（为了数学可辨识，通常固定常数 $s = 1$ 或 $0.1$，不用估计）；$dW(\tau)$ 为每毫秒随机白噪声。

---

## §5.2 肉眼级 RT 分布指纹表（复试最爱考！）

假设甲乙两人都表现得**反应慢**，纯看平均 RT 根本分不清谁怎么了，但拆开 **10% 最快分位、50% 中位数、90% 最慢右尾** 与正确率，一眼就能拆穿：

```text
              [ 正常人的 RT 分布：典型的左陡右缓“偏态单峰” ]
   频次
    ^       *
    |      * *
    |     *   *
    |    *     * *
    |   *          * * *
    +---+----+----+--------+---------> 反应时 RT (ms)
       t0  10%   50%      90%(右尾)
```

| 拧动哪个旋钮 | 心理 / 神经含义 | 正确率变化 | 反应时（RT）分布的**肉眼级独特指纹** |
|---|---|---|---|
| **调低 $\lvert v_{\text{drift}} \rvert$** | 没看懂 / 脑子浆糊 / 信号差 | **显著下降** | **右尾剧烈拉长**（90% 分位大变慢），10% 最快分位几乎没动；整体拉平变矮 |
| **调大 $a$** | 太胆小 / 极度谨慎（宁慢不错） | **显著上升** | **整体拉宽且右移**，10% 和 90% 分位**同步变慢**（经典 Speed–Accuracy Trade-off） |
| **调小 $a$** | 太急躁 / 冲动瞎按 | **显著下降** | **10% 分位极短，出现大量“极快错误（Fast Errors）”**，分布又窄又靠左 |
| **调大 $t_0$** | 眼神慢 / 手指僵硬 / 纯运动迟缓 | **完全不变！** | **整座山峰原封不动整体向右平移**，形状、宽度、偏度丝毫不变 |
| **把 $z$ 偏向 A** | 先入为主偏心 A / 惯性连击 | 选 A 更容易 | 选 A 出现大量超快反应（10% 骤缩），选 B 起跑吃亏、连最快的选 B 都变慢 |

> **一句话秒杀总结**：**低 $v_{\text{drift}}$ 是“又慢又错”，高 $a$ 是“虽慢但准”，高 $t_0$ 是“单纯手慢但形状不变”，低 $a$ 是“又快又错”。**

---

## §5.3 公式 4：RL-DDM 耦合桥梁（昨天的记忆如何变成今天的推力？）

把 L03 的强化学习（RL）和上面的 DDM 咔哒一声咬合，就得到主力引擎 **RL-DDM**（Pedersen et al., 2017; Fontanesi et al., 2019）：

- **基础线性耦合版**：
  $$v_{\text{drift}, t} = v_0 \cdot (Q_{A,t} - Q_{B,t})$$
- **进阶防饱和版（Fontanesi et al., 2019）**：
  $$v_{\text{drift}, t} = v_{\max} \cdot \tanh\big(\kappa \cdot (Q_{A,t} - Q_{B,t})\big)$$

**直觉翻译**：
- $v_0 > 0$（漂移缩放系数 / 价值敏感度）就像放大器，把心里的一分价值差 $(Q_{A,t} - Q_{B,t})$ 放大成多强的一股决策推力；
- 神经元放电频率不可能无限飙升（生理上有发放率天花板），$\tanh$ 是一条漂亮的 S 型饱和曲线，保证价值差再大，推力也平滑封顶在 $v_{\max}$。

> [!warning] 审稿必考预警：$\alpha$ 与 $v_0$ 的参数耦合（Trade-off）怎么解开？
> 在任务早期，$\alpha$ 变慢（学不出价值差）和 $v_0$ 变小（价值差放大倍率低）都会显得“又慢又错”。**为什么 McCoy & Lawson (2025) 的 540 试次能拆开它们？**
> - **靠时间动态分离**：规则刚反转后前 5–10 个试次的恢复斜率把 **$\alpha$** 钉死；到了中后期稳态平台期，$Q_A - Q_B$ 已经稳定，这时的稳态准确率和稳态 RT 偏态右尾把 **$v_0$** 钉死！

---

## §5.4 45 行 DDM 游乐场脚本（亲手验证 4 个旋钮指纹！）

用最直白的**欧拉–丸山（Euler–Maruyama）随机游走**，每 1 毫秒走一小步，直接画图对比 4 组设定：

```python
import numpy as np
import matplotlib.pyplot as plt

def simulate_ddm(n_trials=1500, v_drift=1.2, a=1.4, z=0.5, t0=0.25, s=1.0, dt=0.001, seed=42):
    """每 1 毫秒模拟一次布朗运动撞上下边界，返回 (choices, rts)"""
    rng = np.random.default_rng(seed)
    sqrt_dt = np.sqrt(dt)
    choices, rts = np.zeros(n_trials, dtype=int), np.zeros(n_trials)

    for i in range(n_trials):
        x, step = z * a, 0
        while 0.0 < x < a and step < 5000:  # 最长模拟 5 秒防止死循环
            x += v_drift * dt + s * sqrt_dt * rng.standard_normal()
            step += 1
        choices[i] = 1 if x >= a else 0     # 1=撞上边界(正确选A), 0=撞下边界(错选B)
        rts[i] = t0 + step * dt
    return choices, rts

configs = [
    ("基线 (v=1.2, a=1.4, t0=0.25)", dict(v_drift=1.2, a=1.4, z=0.5, t0=0.25)),
    ("没看懂: 低 v_drift=0.4",        dict(v_drift=0.4, a=1.4, z=0.5, t0=0.25)),
    ("太胆小: 高边界 a=2.2",          dict(v_drift=1.2, a=2.2, z=0.5, t0=0.25)),
    ("纯手慢: 高硬件延迟 t0=0.55",    dict(v_drift=1.2, a=1.4, z=0.5, t0=0.55)),
]

fig, axes = plt.subplots(2, 2, figsize=(11, 7), sharex=True)
for ax, (name, kw) in zip(axes.flat, configs):
    ch, rt = simulate_ddm(**kw)
    q10, q50, q90 = np.quantile(rt, [0.10, 0.50, 0.90])
    ax.hist(rt, bins=40, range=(0, 3.0), density=True, alpha=0.75, color="#4ea898")
    for q, ls in [(q10, ":"), (q50, "-"), (q90, "--")]:
        ax.axvline(q, color="#222", ls=ls, lw=1.2)
    ax.set_title(f"{name}\nAcc={ch.mean():.1%} | Q10={q10:.2f}s, Q50={q50:.2f}s, Q90={q90:.2f}s")
    ax.set_xlabel("RT (s)")

plt.tight_layout()
plt.show()
```

---

## 📝 学习笔记与自检

> [!note]- 过关自检（先合上屏幕口答，再展开核对）
> **Q**：如果在实验里发现高焦虑组比低焦虑组平均 RT 慢了 200 ms，仅凭这一个数字能说明“高焦虑者更谨慎”吗？怎么用本课的 4 个参数排除其他可能？
> - **参考思路**：绝对不能！慢 200 ms 至少有三种截然不同的原因：① 确实更谨慎（高 $a$，10% 和 90% 分位同步右移，但**准确率上升**）；② 脑内焦虑反刍拖垮信噪比（低 $|v_{\text{drift}}|$，90% 右尾暴涨，**准确率下降**）；③ 单纯视觉或运动启动慢（高 $t_0$，整峰右移，**准确率完全不变**）。必须联合准确率与 10%/50%/90% 分位 RT 形态才能拆开。

- 我的 DDM 游乐场 Q10/Q50/Q90 实测观察（顺便试试加一组 `z=0.75` 看选 A vs 选 B 的最快 RT 差距）：
  - 

---

## 🤖 AI 伴读与随堂自测记录

> 随时划选公式或代码问右侧 AI，学完后点右侧 `🏁 本课收尾`。
