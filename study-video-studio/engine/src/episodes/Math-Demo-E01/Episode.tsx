import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import {
  CameraCut,
  CameraRig,
  NumberTicker,
  RoughAnnotation,
  SignalBeam,
  SplitMaskText,
  SplitPair,
  easeEO,
} from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import {
  DarkBoardStage,
  MATH_C,
  MATH_FONT,
  FormulaBlock,
  TexMorph,
  CoordinatePlane,
  PhasePortrait,
  DistributionPlot,
  type PhaseBand,
} from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

/**
 * 100% 忠实复现 models_ssm.py 的 120 试次 5 阶段双系统状态空间前向仿真
 * Baseline (1-30) -> A(+45°, 31-84) -> No-FB1 (85-90) -> B(-45°, 91-114) -> No-FB2 (115-120)
 */
function simulateSSM(As: number, Bs: number, Af: number, Bf: number, lam: number) {
  const yPts: Array<[number, number]> = [];
  const xsPts: Array<[number, number]> = [];
  const xfPts: Array<[number, number]> = [];
  const phasePts: Array<[number, number]> = [];
  let xs = 0;
  let xf = 0;
  for (let t = 0; t < 120; t++) {
    const tn = t + 1;
    const isNoFb = (t >= 84 && t < 90) || (t >= 114 && t < 120);
    const rot = t >= 30 && t < 84 ? 45 : t >= 90 && t < 114 ? -45 : 0;
    const yHat = isNoFb ? xs : xs + xf;
    yPts.push([tn, yHat]);
    xsPts.push([tn, xs]);
    xfPts.push([tn, isNoFb ? 0 : xf]);
    phasePts.push([xs, isNoFb ? 0 : xf]);
    if (isNoFb) {
      xs = As * xs;
      xf = Af * xf;
    } else {
      const eTask = rot - (xs + xf);
      const eImp = rot - xs - lam * xf;
      xs = As * xs + Bs * eImp;
      xf = Af * xf + Bf * eTask;
    }
  }
  return { yPts, xsPts, xfPts, phasePts };
}

// 预计算真实论文典型中位参数曲线（零运行时随机性）
const SPE_SIM = simulateSSM(0.99, 0.011, 0.919, 0.297, 0.0);
// TE 偷偷放大 3.4x B_s（0.0363）在 A 相冒充 SPE，但在 B 相 + No-FB2 明显过冲偏负！
const TE_SIM = simulateSSM(0.99, 0.0363, 0.919, 0.297, 1.0);

const BANDS_120: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base', color: '#64748B', opacity: 0.06 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.06 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.14 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.08 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.2 },
];

/**
 * Study Video Studio · Math Pack Gold Demo (`Math-Demo-E01`)
 * 零散文视觉电影 + 词元即物体（Word-as-Object）美学锚点：
 * - 纯暗黑虚空 DarkBoardStage + 胶片颗粒 + SplitMaskText（仅首尾镜出主标题）
 * - 中间镜零臃肿 StageHeader、零长句散文，全部空间交给无框公式/坐标系/流场与短词动力学
 */
export const Episode: React.FC = () => {
  const { shot, u, exitU, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  // ==================== S01: 开场定调（SplitMaskText + 120 试次全貌） ====================
  if (sid === 'S01') {
    const pDraw = sub(u, 0.04, 0.78, easeEO);
    const pDropAnn = cueWindow(shot, u, 'drop', 0.3, easeEO, 0.62);
    const trackerX = lerp(8, 88, pDraw);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · STATE-SPACE MODEL" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={22}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 14 }}>
              <SplitMaskText
                text="双系统状态空间与误差之争"
                u={sub(u, 0, 0.34, easeEO)}
                fontSize={44}
                fontWeight={800}
                color={MATH_C.text}
              />
            </div>

            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1700}
                height={650}
                xDomain={[1, 120]}
                yDomain={[-50, 52]}
                xTicks={[1, 30, 60, 85, 91, 115, 120]}
                yTicks={[-45, -20, 0, 20, 45]}
                xLabel="Trial (TN)"
                yLabel="Hand Angle (°)"
                bands={BANDS_120}
                curves={[
                  {
                    id: 'total-y',
                    label: '总输出 ŷ',
                    points: SPE_SIM.yPts,
                    color: MATH_C.white,
                    strokeWidth: 4,
                    progress: lerp(0.05, 0.75, pDraw),
                    glow: true,
                  },
                  {
                    id: 'slow-xs',
                    label: '慢系统 x_s',
                    points: SPE_SIM.xsPts,
                    color: MATH_C.cyan,
                    strokeWidth: 3.2,
                    dashed: true,
                    progress: lerp(0.05, 0.75, pDraw),
                  },
                ]}
                valueTracker={{
                  x: trackerX,
                  label: 'ŷ',
                  showTangent: false,
                  curveIndex: 0,
                }}
                annotations={[
                  {
                    x: 87,
                    y: SPE_SIM.xsPts[86][1],
                    text: '残余 +12.4°',
                    color: MATH_C.amber,
                    dx: -175,
                    dy: -64,
                    progress: pDropAnn,
                  },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S02: 无框双系统方程 + 实时拆分（零 StageHeader / 零散文） ====================
  if (sid === 'S02') {
    const pSlow = cueWindow(shot, u, 'slow', 0.34, easeEO, 0.38);
    const pFast = cueWindow(shot, u, 'fast', 0.34, easeEO, 0.68);
    const drawAll = sub(u, 0.05, 0.85, easeEO);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="02 · TWO-RATE RECURRENCE">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.43}
            left={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                <FormulaBlock
                  fontSize={31}
                  variant="frameless"
                  lines={[
                    {
                      label: '慢系统',
                      latex: String.raw`\color{#38BDF8}{x_{s,t+1}} = \color{#38BDF8}{A_s}\,x_{s,t} + \color{#38BDF8}{B_s}\,e_{\text{imp},t}`,
                      accent: MATH_C.cyan,
                      reveal: sub(u, 0.04, 0.35, easeEO),
                      active: pSlow > 0.1 && pFast < 0.2,
                    },
                    {
                      label: '快系统',
                      latex: String.raw`\color{#FBBF24}{x_{f,t+1}} = \color{#FBBF24}{A_f}\,x_{f,t} + \color{#FBBF24}{B_f}\,e_{\text{task},t}`,
                      accent: MATH_C.amber,
                      reveal: sub(u, 0.32, 0.62, easeEO),
                      active: pFast > 0.1,
                    },
                  ]}
                  legend={[
                    { symbol: 'A', meaning: '保留率', color: MATH_C.cyan },
                    { symbol: 'B', meaning: '学习率', color: MATH_C.amber },
                    { symbol: 'ŷ', meaning: 'x_s + x_f', color: MATH_C.white },
                  ]}
                />

                {/* 词元即物体：短词动力学对照 */}
                <svg width={520} height={88} viewBox="0 0 520 88" style={{ overflow: 'visible' }}>
                  <SplitPair
                    progress={sub(u, 0.26, 0.72, easeEO)}
                    distance={18}
                    left={
                      <g transform="translate(24, 44)">
                        <text x={0} y={-8} fill={MATH_C.cyan} fontFamily={MATH_FONT.mono} fontSize={18} fontWeight={700}>
                          B_s = 0.011
                        </text>
                        <text x={0} y={18} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={600}>
                          慢学牢记
                        </text>
                      </g>
                    }
                    right={
                      <g transform="translate(260, 44)">
                        <text x={0} y={-8} fill={MATH_C.amber} fontFamily={MATH_FONT.mono} fontSize={18} fontWeight={700}>
                          B_f = 0.297
                        </text>
                        <text x={0} y={18} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={600}>
                          快学快撤
                        </text>
                      </g>
                    }
                  />
                </svg>
              </div>
            }
            right={
              <CoordinatePlane
                width={980}
                height={660}
                xDomain={[1, 120]}
                yDomain={[-50, 52]}
                xTicks={[1, 30, 85, 91, 115, 120]}
                yTicks={[-45, 0, 20, 45]}
                xLabel="Trial (TN)"
                yLabel="Angle (°)"
                bands={BANDS_120}
                curves={[
                  {
                    id: 'y',
                    label: 'ŷ',
                    points: SPE_SIM.yPts,
                    color: 'rgba(241, 245, 249, 0.34)',
                    strokeWidth: 2.5,
                    progress: 1,
                    showEndDot: false,
                  },
                  {
                    id: 'xs',
                    label: 'x_s',
                    points: SPE_SIM.xsPts,
                    color: MATH_C.cyan,
                    strokeWidth: 4,
                    glow: true,
                    progress: clamp(drawAll * 1.1, 0, 1),
                  },
                  {
                    id: 'xf',
                    label: 'x_f',
                    points: SPE_SIM.xfPts,
                    color: MATH_C.amber,
                    strokeWidth: 3.6,
                    glow: pFast > 0.1,
                    progress: sub(u, 0.28, 0.88, easeEO),
                  },
                ]}
                valueTracker={{
                  x: lerp(6, 116, drawAll),
                  label: 'x_s',
                  showTangent: true,
                  curveIndex: 1,
                }}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S03: TexMorph + Word-as-Object 误差通路动力学 ====================
  if (sid === 'S03') {
    const pCancel = cueWindow(shot, u, 'cancel', 0.34, easeEO, 0.44);
    const pLam = cueWindow(shot, u, 'lambda', 0.34, easeEO, 0.74);
    const morphProgress = sub(u, 0.24, 0.68, easeEO);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="03 · SPE vs TE">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 56, alignItems: 'center' }}>
              {/* 左侧：TexMorph 跨式变形 + 手绘圈注短词 */}
              <div style={{ flex: '0 0 54%', display: 'flex', flexDirection: 'column', gap: 34 }}>
                <TexMorph
                  from={String.raw`e_{\text{spe},t} = \color{#FB7185}{\cancel{x_f}} - \big(\color{#38BDF8}{x_{s,t}} + \color{#FB7185}{\cancel{x_f}} - r_t\big) = r_t - \color{#38BDF8}{x_{s,t}}`}
                  to={String.raw`e_{\text{imp},t} = r_t - \color{#38BDF8}{x_{s,t}} - \color{#FB7185}{\lambda}\cdot x_{f,t}`}
                  u={morphProgress}
                  fontSize={38}
                  accentColor={pLam > 0.25 ? MATH_C.coral : MATH_C.cyan}
                  bridgeLabel="x_f 抵消 → 权重 λ"
                  sharedTerms={['r_t', 'x_{s,t}']}
                />

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 32,
                    fontFamily: MATH_FONT.cn,
                    fontSize: 18,
                    color: MATH_C.muted,
                  }}
                >
                  <RoughAnnotation type="underline" u={pCancel} color={MATH_C.cyan} padding={4}>
                    <span style={{ fontFamily: MATH_FONT.mono, fontWeight: 700, color: MATH_C.cyan }}>
                      独立并行
                    </span>
                  </RoughAnnotation>
                  <span>·</span>
                  <RoughAnnotation type="circle" u={pLam} color={MATH_C.coral} padding={8}>
                    <span style={{ fontFamily: MATH_FONT.mono, fontWeight: 700, color: MATH_C.coral }}>
                      λ ∈ [0, 1]
                    </span>
                  </RoughAnnotation>
                </div>
              </div>

              {/* 右侧：Word-as-Object 动力学因果流（零长句，短词+信号脉冲） */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 28,
                  paddingLeft: 32,
                  borderLeft: `1px solid ${MATH_C.hairline}`,
                }}
              >
                <svg width={620} height={360} viewBox="0 0 620 360" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
                  {/* 分支 1：SPE 并行 (λ=0) */}
                  <g opacity={pLam > 0.45 ? 0.36 : 1}>
                    <text x={16} y={32} fill={MATH_C.cyan} fontFamily={MATH_FONT.mono} fontSize={16} fontWeight={700}>
                      λ = 0 · SPE
                    </text>
                    <SplitPair
                      progress={pCancel}
                      distance={12}
                      axis="y"
                      left={
                        <g>
                          <text x={36} y={76} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700}>
                            前额叶
                          </text>
                          <SignalBeam d="M 118 70 L 318 70" u={(idlePhase + 0.1) % 1} color={MATH_C.amber} strokeWidth={2.5} repeat />
                          <text x={338} y={76} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={18} fontWeight={600}>
                            瞄准偏转
                          </text>
                        </g>
                      }
                      right={
                        <g>
                          <text x={36} y={132} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700}>
                            小脑
                          </text>
                          <SignalBeam d="M 118 126 L 318 126" u={idlePhase} color={MATH_C.cyan} strokeWidth={3} repeat />
                          <text x={338} y={132} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={18} fontWeight={700}>
                            独立学习
                          </text>
                        </g>
                      }
                    />
                  </g>

                  {/* 分支 2：TE 误差竞争 (λ=1) */}
                  <g transform="translate(0, 185)" opacity={sub(u, 0.35, 0.68, easeEO)}>
                    <text x={16} y={24} fill={MATH_C.coral} fontFamily={MATH_FONT.mono} fontSize={16} fontWeight={700}>
                      λ = 1 · TE
                    </text>
                    <text x={36} y={72} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700}>
                      前额叶
                    </text>
                    <SignalBeam d="M 118 66 Q 210 66 250 96" u={pLam} color={MATH_C.coral} strokeWidth={3} />
                    <text x={256} y={102} fill={MATH_C.coral} fontFamily={MATH_FONT.cn} fontSize={19} fontWeight={700}>
                      截胡总误差
                    </text>
                    <SignalBeam d="M 368 96 L 478 96" u={clamp(pLam * 1.2 - 0.15, 0, 1)} color={MATH_C.coral} strokeWidth={2.2} />
                    <text x={492} y={102} fill={MATH_C.coral} fontFamily={MATH_FONT.cn} fontSize={19} fontWeight={700}>
                      误差饥饿
                    </text>
                    <text x={36} y={132} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700}>
                      小脑
                    </text>
                    <line x1={118} y1={126} x2={236} y2={106} stroke={MATH_C.hairline} strokeWidth={1.5} strokeDasharray="4 4" />
                  </g>
                </svg>

                {/* 极细连续谱滑尺 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    fontFamily: MATH_FONT.mono,
                    fontSize: 15,
                    opacity: sub(u, 0.55, 0.85, easeEO),
                  }}
                >
                  <span style={{ color: MATH_C.cyan }}>λ=0</span>
                  <div style={{ flex: 1, position: 'relative', height: 2, background: `linear-gradient(90deg, ${MATH_C.cyan}, ${MATH_C.coral})` }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: `${(pLam * 100).toFixed(1)}%`,
                        top: -5,
                        width: 12,
                        height: 12,
                        marginLeft: -6,
                        borderRadius: 99,
                        backgroundColor: MATH_C.white,
                        boxShadow: `0 0 12px ${MATH_C.coral}`,
                      }}
                    />
                  </div>
                  <span style={{ color: MATH_C.coral }}>λ=1</span>
                </div>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S04: 前 90 题 TE 冒充（零 StageHeader / NumberTicker 微标） ====================
  if (sid === 'S04') {
    const pMimic = cueWindow(shot, u, 'mimic', 0.36, easeEO, 0.45);
    const spe90 = SPE_SIM.xsPts.slice(0, 90);
    const te90 = TE_SIM.xsPts.slice(0, 90);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="04 · TRIALS 1–90">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 20, marginBottom: 8, marginRight: 18 }}>
              <span style={{ fontFamily: MATH_FONT.cn, fontSize: 16, color: MATH_C.muted }}>
                伪装重合
              </span>
              <RoughAnnotation type="circle" u={sub(u, 0.56, 0.86, easeEO)} color={MATH_C.amber} padding={8}>
                <NumberTicker
                  from={0.011}
                  to={0.0363}
                  u={pMimic}
                  decimals={3}
                  prefix="TE B_s = "
                  suffix=" (×3.4)"
                  fontSize={24}
                  fontWeight={700}
                  color={MATH_C.coral}
                />
              </RoughAnnotation>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1720}
                height={680}
                xDomain={[1, 90]}
                yDomain={[-5, 24]}
                xTicks={[1, 30, 50, 70, 84, 90]}
                yTicks={[0, 5, 10, 15, 20]}
                xLabel="Trial 1–90"
                yLabel="x_s (°)"
                bands={BANDS_120.slice(0, 3)}
                curves={[
                  {
                    id: 'spe-90',
                    label: 'SPE',
                    points: spe90,
                    color: MATH_C.cyan,
                    strokeWidth: 4.2,
                    glow: true,
                    progress: sub(u, 0.04, 0.65, easeEO),
                  },
                  {
                    id: 'te-90',
                    label: 'TE ×3.4',
                    points: te90,
                    color: MATH_C.coral,
                    strokeWidth: 3.4,
                    dashed: true,
                    progress: lerp(0.2, 1.0, pMimic),
                  },
                ]}
                valueTracker={{
                  x: lerp(18, 86, pMimic),
                  label: 'TE',
                  showTangent: true,
                  curveIndex: 1,
                }}
                annotations={[
                  {
                    x: 86,
                    y: spe90[85][1],
                    text: '无法裁决',
                    color: MATH_C.amber,
                    dx: -160,
                    dy: -54,
                    progress: sub(u, 0.55, 0.88, easeEO),
                  },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S05: Block 4–5 反向反转 + CameraRig 推入 No-FB2（零 StageHeader） ====================
  if (sid === 'S05') {
    const pRev = cueWindow(shot, u, 'reverse', 0.42, easeEO, 0.25);
    const pOver = cueWindow(shot, u, 'overshoot', 0.34, easeEO, 0.64);
    const pZoom = cueWindow(shot, u, 'overshoot', 0.46, easeEO, 0.54);
    const prog = lerp(0.74, 1.0, pRev);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="05 · BLOCK 4–5 (NO-FB2)">
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CameraRig
                u={pZoom}
                fromZoom={1}
                zoom={1.36}
                fromX={0.5}
                fromY={0.5}
                focusX={0.62}
                focusY={0.41}
                style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <CoordinatePlane
                  width={1720}
                  height={700}
                  xDomain={[1, 120]}
                  yDomain={[-12, 22]}
                  xTicks={[1, 30, 85, 91, 114, 120]}
                  yTicks={[-10, -5, 0, 5, 10, 15, 20]}
                  xLabel="Trial 1–120"
                  yLabel="x_s (°)"
                  bands={BANDS_120}
                  curves={[
                    {
                      id: 'spe-full',
                      label: 'SPE -2.67°',
                      points: SPE_SIM.xsPts,
                      color: MATH_C.cyan,
                      strokeWidth: 4.4,
                      glow: true,
                      progress: prog,
                    },
                    {
                      id: 'te-full',
                      label: 'TE 过冲',
                      points: TE_SIM.xsPts,
                      color: MATH_C.coral,
                      strokeWidth: 3.8,
                      dashed: true,
                      glow: pOver > 0.2,
                      progress: prog,
                    },
                  ]}
                  valueTracker={{
                    x: lerp(92, 118, pOver),
                    label: 'TE',
                    showTangent: true,
                    curveIndex: 1,
                  }}
                  annotations={[
                    {
                      x: 117,
                      y: TE_SIM.xsPts[116][1],
                      text: 'ΔBIC -2381',
                      color: MATH_C.coral,
                      dx: -175,
                      dy: 32,
                      progress: pOver,
                    },
                    {
                      x: 117,
                      y: SPE_SIM.xsPts[116][1],
                      text: 'PXP 1.000',
                      color: MATH_C.emerald,
                      dx: -165,
                      dy: -84,
                      progress: pOver,
                    },
                  ]}
                />
              </CameraRig>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S06: 二维相平面流场（零 StageHeader / 零散文） ====================
  if (sid === 'S06') {
    const pFlow = cueWindow(shot, u, 'flow', 0.48, easeEO, 0.35);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="06 · PHASE PORTRAIT">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.37}
            left={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
                <FormulaBlock
                  fontSize={27}
                  variant="frameless"
                  lines={[
                    {
                      label: '慢轴 x_s',
                      latex: String.raw`\Delta x_s = -(1-A_s)x_s + B_s(45 - x_s)`,
                      accent: MATH_C.cyan,
                      active: true,
                    },
                    {
                      label: '快轴 x_f',
                      latex: String.raw`\Delta x_f = -(1-A_f)x_f + B_f(45 - x_s - x_f)`,
                      accent: MATH_C.amber,
                    },
                  ]}
                />

                <div style={{ fontFamily: MATH_FONT.mono, fontSize: 17 }}>
                  <RoughAnnotation type="underline" u={pFlow} color={MATH_C.emerald} padding={4}>
                    <span style={{ color: MATH_C.emerald, fontWeight: 700 }}>x_s + x_f = 45°</span>
                  </RoughAnnotation>
                </div>
              </div>
            }
            right={
              <PhasePortrait
                width={1040}
                height={660}
                xDomain={[-12, 30]}
                yDomain={[-38, 38]}
                xLabel="x_s (°)"
                yLabel="x_f (°)"
                fieldFn={(xs, xf) => [
                  -(1 - 0.99) * xs + 0.011 * (45 - xs),
                  -(1 - 0.919) * xf + 0.297 * (45 - xs - xf),
                ]}
                fieldDensity={13}
                sumLines={[{ sum: 45, label: 'x_s + x_f = 45°', color: MATH_C.emerald }]}
                fixedPoints={[
                  { x: 0, y: 0, kind: 'saddle', label: '起点' },
                  { x: 23.5, y: 17.5, kind: 'stable', label: '吸引子' },
                ]}
                trajectories={[
                  {
                    id: 'ssm-phase',
                    points: SPE_SIM.phasePts,
                    color: MATH_C.cyan,
                    progress: lerp(0.15, 1.0, pFlow),
                  },
                ]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S07: 收束镜（SplitMaskText 极简总结 + Student-t 分布） ====================
  const pOut = cueWindow(shot, u, 'outlier', 0.36, easeEO, 0.46);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="07 · ROBUST FIT">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={64} paddingBottom={146}>
          <div style={{ marginBottom: 20 }}>
            <SplitMaskText
              text={'厚尾似然抗离群\nStudent-t (ν = 5) 稳锁真实参数'}
              u={sub(u, 0, 0.34, easeEO)}
              fontSize={34}
              fontWeight={800}
              lineHeight={1.25}
            />
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 48, alignItems: 'center' }}>
            <div style={{ flex: '0 0 54%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DistributionPlot
                width={840}
                height={490}
                xDomain={[-6, 6]}
                xLabel="(y - ŷ) / σ"
                yLabel="Density"
                curves={[
                  {
                    id: 'gauss',
                    label: '高斯',
                    color: MATH_C.coral,
                    kind: 'gaussian',
                    sigma: 1,
                    dashed: true,
                    fillOpacity: 0.08,
                    progress: sub(u, 0.04, 0.45, easeEO),
                  },
                  {
                    id: 't5',
                    label: 't5 (ν=5)',
                    color: MATH_C.cyan,
                    kind: 'student_t',
                    sigma: 1,
                    df: 5,
                    fillOpacity: 0.18,
                    progress: sub(u, 0.12, 0.55, easeEO),
                  },
                ]}
                markers={[
                  {
                    x: 4.8,
                    label: '+50° 离群',
                    color: MATH_C.amber,
                    progress: pOut,
                  },
                ]}
              />
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 28,
                paddingLeft: 32,
                borderLeft: `1px solid ${MATH_C.hairline}`,
              }}
            >
              <FormulaBlock
                compact
                fontSize={27}
                variant="accent"
                lines={[
                  {
                    label: '高斯 · 平方爆炸',
                    latex: String.raw`-\log \mathcal{N} \propto \color{#FB7185}{\frac{(x-\mu)^2}{2\sigma^2}}`,
                    accent: MATH_C.coral,
                    active: pOut < 0.3,
                  },
                  {
                    label: 't5 · 对数减震',
                    latex: String.raw`-\log t_5 \propto 3\ln\!\left(1 + \color{#38BDF8}{\frac{(x-\mu)^2}{5\sigma^2}}\right)`,
                    accent: MATH_C.cyan,
                    active: pOut >= 0.3,
                  },
                ]}
              />

              <div>
                <RoughAnnotation type="underline" u={sub(u, 0.28, 0.72, easeEO)} color={MATH_C.emerald} padding={5}>
                  <NumberTicker
                    from={0.85}
                    to={0.9945}
                    u={sub(u, 0.22, 0.72, easeEO)}
                    decimals={4}
                    prefix="PPC R² = "
                    fontSize={24}
                    fontWeight={700}
                    color={MATH_C.emerald}
                  />
                </RoughAnnotation>
              </div>
            </div>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
