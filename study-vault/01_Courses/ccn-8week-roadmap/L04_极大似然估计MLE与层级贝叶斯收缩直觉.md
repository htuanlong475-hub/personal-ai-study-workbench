---
type: lesson
course: ccn-8week-roadmap
lesson_id: L04
title: 极大似然估计MLE与层级贝叶斯收缩直觉
modality: text
status: todo
stage: 1
source_path: "d:/agent/零基础计算认知通关地图.md"
last_studied:
blindspots: []
practice_task: "在 Jupyter 跑通本课 35 行 scipy.optimize.minimize 拟合脚本，拿 L03 虚拟小人生成的数据成功反推出真参数 (alpha_pos, alpha_neg, beta)，并试试把试次数从 120 改到 540 看估计准度变化"
practice_done: false
cssclasses:
  - study-reading
tags:
  - study/text
  - course/ccn-8week-roadmap
---

# L04 · 极大似然估计（MLE）与层级贝叶斯收缩直觉

> 上一课：[[L03_强化学习RPE与非对称学习率手搓虚拟小人]] ｜ 返回 [[00_课程总览]] ｜ 下一课：[[L05_漂移扩散模型DDM与RL-DDM耦合机制]]

> [!abstract] 本课 30 秒导读
> - **本课解决什么**：打通“正向造假人（模拟）”之后的另一半闭环——**反向破案（拟合）**。绝不背枯燥公式推导，只用大白话吃透 **极大似然估计（MLE）**、**负对数似然（NLL）**、以及顶刊最爱的 **层级贝叶斯部分池化收缩（Shrinkage）**。
> - **进阶防雷**：提前避开复试高频加分考点——层级贝叶斯做个体差异相关时的“收缩陷阱（Boehm et al., 2018）”。

---

## §4.1 极大似然估计（MLE）与负对数似然（NLL）

假设你拿到一个真人 540 轮的按键记录。模型拟合到底在干嘛？**就像侦探破案：**

1. **猜参数算概率**：如果你猜这个人 $\alpha = 0.2,\; \beta = 3$，把这组参数代进 RL 模型，能算出他在第 1 轮选了实际那个键的概率 $p_1$、第 2 轮的概率 $p_2$……直到 $p_{540}$。
2. **为什么一定要取对数（Log-likelihood）？**
   这 540 轮同时发生的联合概率是 $p_1 \times p_2 \times \cdots \times p_{540}$。哪怕每轮概率都有 $0.7$，连乘 540 次后 $0.7^{540} \approx 10^{-84}$，电脑浮点精度很快会直接下溢变成 `0.0`！数学家妙手一挥——取自然对数 $\ln$，把**连乘变成连加**：
   $$\text{Log-Likelihood} = \sum_{t=1}^{540} \ln(p_t)$$
3. **再加个负号变成“总吃惊度（NLL）”**：
   因为概率 $p_t \in (0, 1)$ 的对数是负数，给前面添个负号变成正数，叫做**负对数似然（Negative Log-Likelihood，简称 NLL）**：
   $$\text{NLL} = -\sum_{t=1}^{540} \ln(p_t)$$
   - 模型猜得越准（$p_t$ 越接近 $1$）$\implies$ $-\ln(p_t)$ 越接近 $0$（**一点也不吃惊**）；
   - 模型猜错了（$p_t = 0.01$）$\implies$ $-\ln(0.01) \approx 4.6$（**大吃一惊，扣重分！**）。
4. **一句话总结拟合**：**让电脑自动拧动旋钮 $(\alpha^+, \alpha^-, \beta)$，找到让总吃惊度 NLL 最小的那组参数！**

---

## §4.2 35 行实战代码：给 L03 虚拟小人“反向破案”

直接接在 L03 代码后面跑，3 分钟亲眼见证 `scipy.optimize.minimize` 怎么从一堆 0/1 按键里把你藏起来的真实参数抠出来：

```python
import numpy as np
from scipy.optimize import minimize

def rl_nll(params, choices, outcomes):
    """给定一组猜测参数，计算小人整套按键记录的负对数似然 (NLL)"""
    alpha_pos, alpha_neg, beta = params
    Q = np.array([0.5, 0.5])
    nll = 0.0

    for c, r in zip(choices, outcomes):
        # 计算本轮选 A 的概率，并防 log(0) 做了极小裁剪
        p_A = 1.0 / (1.0 + np.exp(-beta * (Q[0] - Q[1])))
        p_chosen = p_A if c == 0 else (1.0 - p_A)
        p_chosen = np.clip(p_chosen, 1e-10, 1.0 - 1e-10)
        nll -= np.log(p_chosen)

        # 用真实结果更新 Q 值
        rpe = r - Q[c]
        lr = alpha_pos if rpe >= 0 else alpha_neg
        Q[c] = Q[c] + lr * rpe
    return nll

# 1. 用已知真参数造一个 540 试次的假人（复用 L03 的 simulate_rl_agent）
env_540 = np.tile(np.concatenate([np.full(45, 0.75), np.full(45, 0.25)]), 6)
true_params = (0.20, 0.65, 4.0)
sim_choices, sim_outcomes, _ = simulate_rl_agent(
    env_540, alpha_pos=true_params[0], alpha_neg=true_params[1], beta=true_params[2], seed=7
)

# 2. 把真参数藏起来，只给优化器看 choices 和 outcomes，让它反推！
res = minimize(
    rl_nll,
    x0=[0.5, 0.5, 2.0],                     # 随便给个初始猜想
    args=(sim_choices, sim_outcomes),
    bounds=[(0.01, 0.99), (0.01, 0.99), (0.1, 20.0)],
    method="L-BFGS-B",
)
print(f"真实参数: a+={true_params[0]:.2f}, a-={true_params[1]:.2f}, beta={true_params[2]:.2f}")
print(f"反推结果: a+={res.x[0]:.2f}, a-={res.x[1]:.2f}, beta={res.x[2]:.2f} | NLL={res.fun:.2f}")
```

---

## §4.3 为什么顶刊更偏爱层级贝叶斯（Hierarchical Bayesian）？

单人独立跑 MLE 有个大毛病：给 240 个人分别拟合时，只要有几个人某一段手抖乱按，MLE 就可能给他们估出极其荒谬的极端值（比如 $\beta = 500$ 或 $\alpha = 0.999$）。

**层级贝叶斯（Hierarchical Bayesian Estimation）**的思路优雅得多——它多加了一层“群体常识”：

```text
         [ 群体层分布：全人类 240 人的学习率大概集中在 μ ≈ 0.30 左右 ]
                                    │
                  ┌─────────────────┼─────────────────┐
                  ▼                 ▼                 ▼
            被试 A（数据很清晰）  被试 B（一般）    被试 C（噪声极大）
            几乎完全听自己的     折中拉回一点      被大力向群体均值拉回
```

- **部分池化收缩（Partial Pooling / Shrinkage）**：每个人的估计值既听**他自己这 540 轮数据的话**，又适度向**群体均值轻轻拉回**——数据越稀薄/越吵的人被拉回越多，数据越干净的人几乎不动！
- **免费附赠完整不确定性**：MLE 只吐出一个光秃秃的点估计数字；贝叶斯吐出一整条**后验概率分布曲线**和 **95% 最高密度区间（Highest Density Interval，简称 HDI）**，让你一眼看清这个参数估得稳不稳。

> [!warning] 复试超高级加分考点：层级贝叶斯的“收缩陷阱”（Boehm et al., 2018）
> - **错误做法（两步法）**：先把 240 人放在同一个无协变量的群体先验下做层级拟合，再把提取出来的个体后验均值拿去和 **STAI 焦虑分数**做皮尔逊相关。因为收缩效应已经悄悄把所有人的参数往共同均值拉近，后续两步法检验的标准误与自由度会被系统性扭曲！
> - **规范做法（一步法嵌入式层级模型）**：直接把 STAI 分数写进层级回归方程里：
>   $$\alpha_i \sim \text{Normal}\big(\mu_0 + \beta_{\text{STAI}} \cdot \text{STAI}_i,\; \sigma\big)$$
>   直接估计斜率 $\beta_{\text{STAI}}$ 的后验分布和 95% HDI，既享受层级稳健性，又绝不扭曲统计推断！

---

> [!tip] 本课最小动手任务（15 分钟）
> 跑通上面的 35 行 `scipy.optimize.minimize` 拟合脚本，做一次**试次数对照实验**：
> - 先用 `env_540`（540 试次）反推参数，记录误差；
> - 再把试次数砍成 `60` 试次重跑一次，亲眼体会**为什么 McCoy & Lawson (2025) 每人 540 试次对我们是降维优势**！

---

## 📝 Week 3–4 过关自检题

> [!note]- 参考思路（先自己脱稿答完再点开核对）
> **1. 为什么算似然函数时一定要“取对数（Log-likelihood）”，直接把 540 个试次的概率乘起来不行吗？**
> - 540 个小于 1 的概率直接连乘会迅速趋近 0，触发计算机浮点数下溢（Underflow）全变成 `0.0`，无法比较大小也无法求导优化；取自然对数后连乘变连加，既数值稳定又不改变最大值位置（因为 $\ln$ 是单调递增函数）。
>
> **2. 用“给班级里只考了 1 次试的转学生估真实水平”打比方，解释层级贝叶斯的部分池化（Shrinkage）。**
> - 转学生只考了 1 次摸底考拿了 100 分（单次数据量少、运气成分大），你不会立刻断定他每次都考 100（那是独立 MLE），也不会完全忽略他只当他是全班平均 75 分（那是完全池化）；你会把他的 100 分往班级均分 75 拉回一点，估他真实水平在 85–90 左右。等他考满 20 次都 99 分时，数据极充分，估计值就会几乎不再被往均分拉回——这就是部分池化收缩！

- 我的 540 试次 vs 60 试次反推对比记录：
  - 

---

## 🤖 AI 伴读与随堂自测记录

> 随时划选正文点浮窗「问 AI」，或完成后点右侧 `🏁 本课收尾`。
