---
type: lesson
course: ccn-8week-roadmap
lesson_id: L03
title: 强化学习RPE与非对称学习率手搓虚拟小人
modality: text
status: todo
stage: 1
source_path: "d:/agent/零基础计算认知通关地图.md"
last_studied:
blindspots: []
practice_task: "在 Jupyter 跑通 45 行虚拟小人脚本，分别把 alpha_neg 拧大到 0.75、把 beta 拧小到 0.01、把 alpha 都设成 0.0，对比观察并记录 3 种异常行为曲线"
practice_done: false
cssclasses:
  - study-reading
tags:
  - study/text
  - course/ccn-8week-roadmap
---

# L03 · 强化学习 RPE 与非对称学习率：手搓虚拟小人

> 上一课：[[L02_Python生存底盘与真实数据三张诊断图]] ｜ 返回 [[00_课程总览]] ｜ 下一课：[[L04_极大似然估计MLE与层级贝叶斯收缩直觉]]

> [!abstract] 本课 30 秒导读
> - **本课解决什么**：吃透主课题的 **公式 1（奖赏预测误差 RPE + Softmax）** 和 **公式 2（非对称学习率 $\alpha^+$ vs $\alpha^-$）**，并掌握计算认知第一黄金律——**先造虚拟小人模拟数据（Simulation），再谈拟合**。
> - **读公式四步法**：生活/生物类比 → 清爽公式 → 逐符号人话翻译 → 拧旋钮看行为变化。

---

## §3.1 公式 1：预测误差（RPE）与学习率（$\alpha$）

### ① 生活与生物学直觉
假设你每天去食堂窗口 A 买饭，过去经验让你心里给窗口 A 打了 **0.6 分**（60% 概率好吃）。今天大厨超常发挥，特别好吃（实际结果 **1 分**）：
- 心里产生 **+0.4 分的“意外惊喜”**（实际 $1$ − 预期 $0.6$）。
- 下次你不会直接改成 $1.0$（万一今天碰巧呢？），也不会死守 $0.6$，而是把预期**往 $1$ 的方向挪一小步**。
- **生物学锚点**：中脑腹侧被盖区（VTA）的**多巴胺（DA）神经元**就是这个实时计分板——预期之内不怎么放电；**比预期好就爆发式放电（正 RPE）**，**比预期差就骤降到基线以下（负 RPE）**，驱动纹状体突触权重增减。

### ② 清爽公式（Rescorla–Wagner 规则 + Softmax 选择规则）
$$\delta_t = r_t - Q_{c,t}$$
$$Q_{c, t+1} = Q_{c, t} + \alpha \cdot \delta_t$$

*(传统纯选择模型的选动作规则 **Softmax**，顺便看清它为什么不够用)*：
$$P(\text{选 } A)_t = \frac{1}{1 + \exp\big(-\beta \cdot (Q_{A,t} - Q_{B,t})\big)}$$

### ③ 逐符号翻译成人话

| 符号 | 名称 | 一句话人话 |
|---|---|---|
| $t,\; c$ | 试次 / 选中项 | 当前第几轮（$1\sim 540$）；这一轮选了 A 还是 B |
| $Q_{c,t}$ | 主观期望价值 | 动手前心里给选项 $c$ 打的分（通常在 $0\sim 1$） |
| $r_t$ | 实际奖赏结果 | 选完屏幕弹出的结果（赢 $=1$，没赢 $=0$） |
| $\delta_t$ | **奖赏预测误差（RPE）** | 现实减去预期的落差（$>0$ 惊喜，$<0$ 失望） |
| $\alpha \in [0,1]$ | **学习率（Learning Rate）** | 把这一次的意外落差吸收多少比例写进记忆 |
| $\beta > 0$ | **逆温度 / 选择确定性** | 多“按心里估值出牌”（越大越死板选高分；越小越像抛硬币） |

### ④ 拧动参数旋钮：肉眼可见的行为变化
- **$\alpha$ 拧大（如 $0.9$）**：变成“金鱼记忆 / 墙头草”。只要好窗口偶尔难吃一次就立刻叛逃——**在稳定噪音环境吃大亏，但在规则刚反转时转身极快**。
- **$\alpha$ 拧小（如 $0.05$）**：变成“老顽固”。抗噪音很强，但一旦规则真反转，会连续几十轮傻傻掉坑。

> [!warning] 纯选择 Softmax 的致命死穴（本课题立项基石！）
> 在纯选择模型里，一个人选了差选项，既可能是 $\alpha$ 没学好（心里算错了 $Q$），也可能是 $\beta$ 太低（随便乱按），而且**它完全扔掉了“这个人犹豫了 0.4 秒还是 2.8 秒才按键”的黄金反应时信息**！

---

## §3.2 公式 2：非对称学习率（$\alpha^+$ vs $\alpha^-$）

### ① 生活与生物学直觉
同样“吃一堑长一智”，乐观派赢一次记半个月、踩雷转身就忘；**高焦虑人群往往相反**：一旦踩雷（没赢），警报拉满立刻记死教训；拿到奖赏却嘀咕“大概是碰巧”，不敢调高预期。
- **神经生物学双通路分离**：基底节纹状体**直接通路（D1 受体，Go 通路）**对多巴胺飙升（正 RPE）敏感，驱动“从赢中学”；**间接通路（D2 受体，NoGo 通路）**对多巴胺骤降（负 RPE）敏感，驱动“从输中学”。

### ② 清爽公式
$$Q_{c, t+1} = \begin{cases} Q_{c, t} + \alpha^+ \cdot (r_t - Q_{c, t}), & \text{如果 } r_t - Q_{c, t} \ge 0 \text{（好消息 / 正意外）} \\ Q_{c, t} + \alpha^- \cdot (r_t - Q_{c, t}), & \text{如果 } r_t - Q_{c, t} < 0 \text{（坏消息 / 负意外）} \end{cases}$$

### ③ 拧动旋钮对比
- **$\alpha^- > \alpha^+$（负性偏向 / 惊弓之鸟模式）**：哪怕 A 真实胜率高达 75%，只要随机连输 1–2 次，$Q_A$ 就断崖式暴跌，表现出极高的**“输了就立刻换边（Lose-Shift）”**，且两个选项的主观估值都会被长期压低。
- **$\alpha^+ > \alpha^-$（乐观粘性模式）**：极强的**“赢了死守、输了也多给几次机会（Win-Stay）”**，但规则反转后拖延很久才肯撒手。

---

## §3.3 亲手跑通并魔改这 45 行“虚拟小人”代码

复制进 Jupyter Notebook 跑起来，**逐个拧动 `alpha_pos`、`alpha_neg`、`beta`**，亲眼看“焦虑型小人”和“淡定型小人”在反转迷宫里怎么打架：

```python
import numpy as np
import matplotlib.pyplot as plt

def simulate_rl_agent(probs_A, alpha_pos=0.3, alpha_neg=0.3, beta=4.0, seed=42):
    """造一个虚拟小人，在胜率会反转的二选一迷宫里玩一遍"""
    rng = np.random.default_rng(seed)
    n_trials = len(probs_A)
    Q = np.array([0.5, 0.5])  # 开局对选项 0(A) 和选项 1(B) 都抱有 0.5 中性预期
    choices, outcomes, q_diff_history = [], [], []

    for t in range(n_trials):
        # 1. Softmax 决策：把心里的分差 (Q[0] - Q[1]) 转成选 A 的概率
        p_A = 1.0 / (1.0 + np.exp(-beta * (Q[0] - Q[1])))
        choice = 0 if rng.random() < p_A else 1  # 0 代表选 A，1 代表选 B

        # 2. 环境发奖：选 A 按 probs_A[t] 发奖，选 B 按 (1 - probs_A[t]) 发奖
        p_win = probs_A[t] if choice == 0 else (1.0 - probs_A[t])
        reward = 1.0 if rng.random() < p_win else 0.0

        # 3. 计算预测误差 RPE 并用非对称学习率更新所选选项的 Q 值
        rpe = reward - Q[choice]
        lr = alpha_pos if rpe >= 0 else alpha_neg
        Q[choice] = Q[choice] + lr * rpe

        choices.append(choice)
        outcomes.append(reward)
        q_diff_history.append(Q[0] - Q[1])
    return np.array(choices), np.array(outcomes), np.array(q_diff_history)

# 构造 120 轮简单测试环境：前 60 轮 A 胜率 75%，第 61 轮突然反转为 25%
env_probs = np.concatenate([np.full(60, 0.75), np.full(60, 0.25)])

# 对比两个虚拟小人：淡定型 vs 坏消息吓破胆的焦虑型 (alpha_neg 很高)
_, _, q_calm = simulate_rl_agent(env_probs, alpha_pos=0.25, alpha_neg=0.25, beta=4.0)
_, _, q_anx  = simulate_rl_agent(env_probs, alpha_pos=0.15, alpha_neg=0.75, beta=4.0)

plt.figure(figsize=(8, 4))
plt.plot(q_calm, label="Calm Agent (a+=0.25, a-=0.25)", lw=2)
plt.plot(q_anx,  label="Anxious Agent (a+=0.15, a-=0.75)", lw=2, ls="--")
plt.axvline(60, color="red", ls=":", label="Reversal Point")
plt.axhline(0, color="gray", lw=0.8)
plt.xlabel("Trial"); plt.ylabel("Subjective Value Diff (Q_A - Q_B)")
plt.legend(); plt.tight_layout(); plt.show()
```

---

> [!tip] 本课最小动手任务（15 分钟）
> 跑通上面的 45 行代码后，做 2 组对照魔改并记下你看到的现象：
> 1. 把 `beta` 改成 `0.01`，观察 `choices` 里选 A 的比例；
> 2. 把 `alpha_pos` 和 `alpha_neg` 都设成 `0.0`，观察 `q_diff_history` 变成一条什么线。

---

## 📝 学习笔记与自检

> [!note]- 过关自检（先自己想清楚再点开核对）
> **Q**：在上面的虚拟小人代码里，如果把 `beta = 0.01`，或者把 `alpha_pos = alpha_neg = 0.0`，生成的数据分别长什么样？如果拿这样的数据去反推另一个参数，会发生什么？
> - **参考思路**：
>   - 当 `beta = 0.01` 时，$P(A)_t \approx 0.5$，小人几乎完全在抛硬币随机乱按——无论他心里 $Q_A - Q_B$ 学得多精准，按键里完全体现不出来，此时去反推学习率 $\alpha$ 会彻底失效（不可辨识）！
>   - 当 `alpha_pos = alpha_neg = 0.0` 时，$Q_A$ 和 $Q_B$ 永远卡死在初始值 `0.5`，分差恒等于 $0$，于是 $\beta \cdot 0 = 0$，小人同样永远 50/50 乱按，此时 $\beta$ 也彻底无法反推！这就是**参数可辨识度退化**的生动第一课。

- 我的拧旋钮实验观察：
  - 

---

## 🤖 AI 伴读与随堂自测记录

> 随时划选某一行代码让 AI 逐词拆解，或完成后点右侧 `🏁 本课收尾`。
