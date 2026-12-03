---
type: lesson
course: ccn-8week-roadmap
lesson_id: L07
title: 波动率卡尔曼滤波VKF与高焦虑三大假说裁决
modality: text
status: todo
stage: 1
source_path: "d:/agent/零基础计算认知通关地图.md"
last_studied:
blindspots: []
practice_task: "在 Jupyter 跑通本课 45 行 VKF 动态学习率模拟器，对比它在 LVHN（稳定高噪声）和 HVLN（频繁反转低噪声）下的动态学习率 k_t 起伏曲线，并尝试把初始噪声 omega_noise 调小看高焦虑“错把噪声当波动”的失控现象"
practice_done: false
cssclasses:
  - study-reading
tags:
  - study/text
  - course/ccn-8week-roadmap
---

# L07 · 波动率卡尔曼滤波（VKF）与高焦虑三大假说裁决

> 上一课：[[L06_顶刊防弹衣三大验证法宝与HSSM工具箱入门]] ｜ 返回 [[00_课程总览]] ｜ 下一课：[[L08_主课题试跑PI质检三连与AI协同科研红线]]

> [!abstract] 本课 30 秒导读
> - **本课解决什么**：吃透把论文深度拉升到一区/二区顶刊的灵魂——**公式 5（波动率卡尔曼滤波 VKF 与分层高斯滤波 HGF）**，用一条极其优雅的分数线同时裁决“高焦虑大脑到底卡在哪里”的三大竞争假说。
> - **记住核心对立**：**分子是“真变天（环境波动 $v_{\text{vol},t}$ / LC-NE）”**，**分母干扰项是“假运气（随机噪声 $\omega_{\text{noise}}$ / ACh）”**！

---

## §7.1 为什么死板学习率 $\alpha$ 搞不定“真变天 vs 假运气”？

假设你在玩两台老虎机，过去 20 把机器 A 一直赢，第 21 把它突然输了。大脑面临一个生死归因难题：
- **可能性 1（随机噪声 Stochasticity / 假运气）**：机器本来就是 75% 赢、25% 输，这次纯属手气背。**正确对策：稳住！降低学习率，别轻举妄动！**（对应基底前脑 **ACh**）
- **可能性 2（环境波动 Volatility / 真变天）**：庄家偷偷把机器 A 调成了 25% 烂机器！**正确对策：拉响警报！飙升学习率，火速切换！**（对应蓝斑 **LC-NE**）

死板的固定 $\alpha$ 是个瞎子——面对真变天和假运气只能迈同一个步子。健康人脑是一台**动态贝叶斯过滤器**，每一轮都会实时重算这一轮该用多大的学习率 $k_t$！

---

## §7.2 公式 5：波动率卡尔曼滤波（VKF，Piray & Daw 2020/2021）

把 VKF 拆成 **“1 个定海神针分式 + 2 步状态更新”**：

**① 灵魂核心——第 $t$ 轮实时动态学习率（卡尔曼增益 $k_t$）**：
$$k_t = \frac{\text{未知度 } w_t + \text{感知变天度 } v_{\text{vol}, t}}{w_t + v_{\text{vol}, t} + \text{感知随机噪声 } \omega_{\text{noise}}}$$

**② 用动态学习率 $k_t$ 更新潜藏胜率信念均值 $m_t$ 与剩余不确定性 $w_t$**：
$$m_{t+1} = m_t + k_t \cdot \big(r_t - s(m_t)\big), \qquad s(m_t) = \frac{1}{1 + e^{-m_t}}$$
$$w_{t+1} = (1 - k_t) \cdot (w_t + v_{\text{vol}, t})$$

**③ 大脑怎么察觉“好像变天了”（波动率 $v_{\text{vol}, t}$ 自适应更新直觉）**：
$$v_{\text{vol}, t+1} = v_{\text{vol}, t} + \lambda \cdot \Big(\underbrace{(m_{t+1} - m_t)^2}_{\text{信念剧烈跳动幅度}} + \text{方差修正项} - v_{\text{vol}, t}\Big)$$

| 符号 | 名称 | 一句话人话 |
|---|---|---|
| $k_t \in (0,1)$ | **动态学习率（卡尔曼增益）** | 本轮给“眼前新结果”分配的信任权重 |
| $m_t,\; s(m_t)$ | 潜藏信念 / 预期胜率 | 心里对胜率的实数估计；经 Logistic 压到 $(0,1)$ |
| $w_t > 0$ | **估计不确定性（后验方差）** | “我对自己当前判断有多没底？”（刚开局大，看久了变小） |
| $v_{\text{vol}, t} > 0$ | **感知环境波动率（Volatility）** | “我觉得庄家现在有多爱偷偷换规则？”（分子 $\uparrow \implies k_t \uparrow$） |
| $\omega_{\text{noise}} > 0$ | **感知随机噪声（Stochasticity）** | “我觉得单次输赢有多大成分纯属掷骰子？”（分母 $\uparrow \implies k_t \downarrow$） |
| $\lambda \in (0,1)$ | **波动率学习率（Meta-LR）** | 大脑察觉“世界变乱 / 恢复平静”的敏感速度 |

> [!note]- 1 分钟秒懂它的“亲兄弟” HGF（分层高斯滤波，Mathys et al. 2014）
> HGF 讲的是同一个故事，只是画成了**三层塔楼**：
> - **1 楼（$x_1$）**：眼前这一轮赢还是输（观测结果）；
> - **2 楼（$x_2$）**：当前潜藏胜率（类似 VKF 的 $m_t$）；
> - **3 楼（$x_3$）**：胜率变化的剧烈程度（对数波动率，类似 VKF 的 $v_{\text{vol}, t}$）。
>
> 每层学习步长同样由“楼上不确定性 ÷ 眼前感官噪声”决定。相比 HGF 容易对超参数敏感甚至偶尔数值发散，**VKF 闭式方程更简洁稳定，且把“噪声 $\omega_{\text{noise}}$”和“波动 $v_{\text{vol}, t}$”写成直白的分子分母对抗关系**，最适合与 HGF 同台对打！

---

## §7.3 盯紧分数线：高焦虑大脑在 2×2 任务中的三大精确假说

把 VKF 接上 DDM（即 **VKF-DDM**），你就能在一篇论文里对高特质焦虑（高 STAI）的三种竞争理论做出终极裁判：

1. **假说 A（蓝斑 NE 失调 / 波动率适应迟钝，Browning et al., 2015）**：焦虑者平时基础波动率 $v_{\text{vol},0}$ 就设得太高（总觉得世界不安全）或 $\lambda$ 太小，导致从稳定块（LV）切到动荡块（HV）时，学习率无法拉开应有的适应差。
2. **假说 B（把随机噪声误判为环境波动，Piray & Daw, 2021）**：分不清分母 $\omega_{\text{noise}}$ 和分子 $v_{\text{vol},t}$——在“低波动高噪声（LVHN，65:35）”里，正常人调大 $\omega_{\text{noise}}$ 稳住心态，高焦虑者却误把随机坏运气当成变天、错误拉高 $v_{\text{vol},t}$，结果被噪音戏耍得疯狂换键！
3. **假说 C（我们课题独创的 DDM 证据累积解耦！）**：也许焦虑者在信念更新层（$k_t$）没坏那么离谱，真正崩掉的是**下游决策执行层**——面对不确定性时要么**拉宽边界 $a_c$ 过度谨慎**，要么**焦虑反刍拖垮漂移率 $v_0$**！

> [!warning] 面向深大方泽鸣老师方向的“策略替代防线”
> 方泽鸣等（2024, *eLife*）提出 **混合策略模型（Mixture-of-Strategies，简称 MOS）** 指出：看似“贝叶斯波动率学习受损”的行为，有时其实是高焦虑个体退化成了更省脑力的简单启发式（如 Win-Stay-Lose-Shift）。因此在模型池里务必纳入**简单启发式 / 选择粘性基线**做对照！

---

## §7.4 45 行 VKF 模拟器：亲眼见证动态学习率 $k_t$ 随环境自动升降

```python
import numpy as np
import matplotlib.pyplot as plt

def simulate_vkf_learning(outcomes, lam=0.15, v0=0.5, omega_noise=1.0):
    """输入一段 0/1 胜负序列，追踪 VKF 动态学习率 k_t 与感知波动率 v_vol"""
    n = len(outcomes)
    m, w, v_vol = 0.0, 1.0, v0
    k_hist, v_hist, p_hist = np.zeros(n), np.zeros(n), np.zeros(n)

    for t, r in enumerate(outcomes):
        # 1. 核心分式：动态卡尔曼增益 k_t（分子=未知+波动，分母+随机噪声）
        k = (w + v_vol) / (w + v_vol + omega_noise)
        p_pred = 1.0 / (1.0 + np.exp(-m))

        # 2. 更新信念均值 m 与后验方差 w（带防负数截断）
        w_old = w
        m_new = m + k * (r - p_pred)
        w_new = (1.0 - k) * (w + v_vol)

        # 3. 觉察“是否变天”：信念跳动 (m_new - m)^2 越大，波动率 v_vol 飙升越猛
        cov = (1.0 - k) * w_old
        v_delta = (m_new - m) ** 2 + w_old + w_new - 2.0 * cov - v_vol
        v_vol = max(1e-3, v_vol + lam * v_delta)

        m, w = m_new, w_new
        k_hist[t], v_hist[t], p_hist[t] = k, v_vol, p_pred
    return k_hist, v_hist, p_hist

# 构造两段对比序列：前 80 轮稳定高噪声 (LVHN, 65%)，后 80 轮频繁反转低噪声 (HVLN, 85% 每 20 轮反转)
rng = np.random.default_rng(123)
p_lvhn = np.full(80, 0.65)
p_hvln = np.tile(np.concatenate([np.full(20, 0.85), np.full(20, 0.15)]), 2)
true_p = np.concatenate([p_lvhn, p_hvln])
obs = (rng.random(len(true_p)) < true_p).astype(float)

k_healthy, v_healthy, _ = simulate_vkf_learning(obs, lam=0.15, v0=0.4, omega_noise=1.5)
k_anxious, v_anxious, _ = simulate_vkf_learning(obs, lam=0.15, v0=0.4, omega_noise=0.25)  # 低估随机噪声！

fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9, 6), sharex=True)
ax1.plot(true_p, "k:", lw=1.5, label="True Win Prob (LVHN -> HVLN)")
ax1.axvline(80, color="red", ls="--", label="Block Switch (to HVLN)")
ax1.set_ylabel("True P(win)"); ax1.legend()

ax2.plot(k_healthy, lw=2, color="#4ea898", label="Healthy (omega_noise=1.5)")
ax2.plot(k_anxious, lw=1.8, ls="--", color="#cf6b6b", label="Noise-blind / Anxious (omega_noise=0.25)")
ax2.axvline(80, color="red", ls="--")
ax2.set_xlabel("Trial"); ax2.set_ylabel("Dynamic Learning Rate (k_t)"); ax2.legend()
plt.tight_layout(); plt.show()
```

---

## 📝 学习笔记与自检

> [!note]- 过关自检（先合上屏幕口答，再点开核对）
> **Q**：盯着 VKF 的分式 $k_t = \frac{w_t + v_{\text{vol},t}}{w_t + v_{\text{vol},t} + \omega_{\text{noise}}}$，如果一个人把“稳定高噪声（LVHN）”错当成了“真变天”，分数线的哪一项变了？行为和 RT 会出现什么组合指纹？
> - **参考思路**：正常人在 LVHN 调大**分母的 $\omega_{\text{noise}}$** 压低 $k_t$；错把噪声当波动的人则会压低 $\omega_{\text{noise}}$ 或拉高**分子的 $v_{\text{vol},t}$**，导致 $k_t$ 虚高，一输就剧烈改估值、疯狂换键；同时因为 $Q_A - Q_B$ 反复震荡贴近 0，传进 DDM 的 $|v_{\text{drift}}|$ 偏低，呈现**慢且易错（90% 右尾拉长）**的独特指纹！

- 我的 VKF 脚本运行观察（正常曲线 vs 低估噪声曲线在 Trial 1–80 和 81–160 的差别）：
  - 

---

## 🤖 AI 伴读与随堂自测记录

> 随时划选正文点浮窗「问 AI」，或学完后点右侧 `🏁 本课收尾`。
