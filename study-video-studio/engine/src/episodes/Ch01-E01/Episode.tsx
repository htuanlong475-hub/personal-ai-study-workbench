import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import {
  CameraCut,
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
  CoordinatePlane,
} from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

// 预计算极简单向适应曲线（Baseline 1-10 -> +45° 11-60）
function buildTrialPoints() {
  const modelPts: Array<[number, number]> = [];
  const dataPts: Array<[number, number]> = [];
  let xs = 0;
  let xf = 0;
  for (let t = 0; t < 60; t++) {
    const tn = t + 1;
    const rot = t >= 10 ? 45 : 0;
    const y = xs + xf;
    modelPts.push([tn, y]);
    // 确定性微扰动模拟真实试次离散点
    const jitter = Math.sin(tn * 1.7) * 1.6 + Math.cos(tn * 0.9) * 0.9;
    dataPts.push([tn, y + jitter]);
    const e = rot - y;
    xs = 0.99 * xs + 0.015 * (rot - xs);
    xf = 0.9 * xf + 0.25 * e;
  }
  return { modelPts, dataPts };
}

const SIM = buildTrialPoints();

function polarEnd(cx: number, cy: number, r: number, degFromTop: number): [number, number] {
  const rad = ((degFromTop - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

const PolarTargetRig: React.FC<{
  cx: number;
  cy: number;
  radius: number;
  handDeg: number;
  cursorDeg: number;
  xsDeg?: number;
  xfDeg?: number;
  showDecomp?: boolean;
  hitGlow?: number;
}> = ({ cx, cy, radius, handDeg, cursorDeg, xsDeg = 0, xfDeg = 0, showDecomp = false, hitGlow = 0 }) => {
  const [tx, ty] = polarEnd(cx, cy, radius, 0);
  const [hx, hy] = polarEnd(cx, cy, radius * 0.92, handDeg);
  const [kx, ky] = polarEnd(cx, cy, radius * 0.92, cursorDeg);
  const [xsx, xsy] = polarEnd(cx, cy, radius * 0.68, xsDeg);

  return (
    <g>
      <circle cx={cx} cy={cy} r={radius} fill="none" stroke={MATH_C.hairline} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={radius * 0.55} fill="none" stroke={MATH_C.hairline} strokeWidth={1} strokeDasharray="4 6" />
      <line x1={cx} y1={cy - radius - 14} x2={cx} y2={cy + radius + 14} stroke={MATH_C.hairline} strokeWidth={1} />
      <line x1={cx - radius - 14} y1={cy} x2={cx + radius + 14} y2={cy} stroke={MATH_C.hairline} strokeWidth={1} />

      {/* 靶心 */}
      <circle
        cx={tx}
        cy={ty}
        r={10 + hitGlow * 4}
        fill={hitGlow > 0.4 ? MATH_C.emerald : 'transparent'}
        fillOpacity={0.25 + hitGlow * 0.55}
        stroke={hitGlow > 0.4 ? MATH_C.emerald : MATH_C.white}
        strokeWidth={2.5}
      />
      <text x={tx + 18} y={ty + 5} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={600}>
        靶心 0°
      </text>

      {/* 手部推进方向 */}
      <line x1={cx} y1={cy} x2={hx} y2={hy} stroke={MATH_C.white} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={6} fill={MATH_C.white} />
      <text x={hx - 24} y={hy - 14} fill={MATH_C.white} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={700}>
        手部方向
      </text>

      {/* 光标实际落点 */}
      <line
        x1={cx}
        y1={cy}
        x2={kx}
        y2={ky}
        stroke={Math.abs(cursorDeg) < 3 ? MATH_C.emerald : MATH_C.coral}
        strokeWidth={3.5}
        strokeDasharray="7 5"
        strokeLinecap="round"
      />
      <circle cx={kx} cy={ky} r={7} fill={Math.abs(cursorDeg) < 3 ? MATH_C.emerald : MATH_C.coral} />
      <text
        x={kx + 14}
        y={ky - 10}
        fill={Math.abs(cursorDeg) < 3 ? MATH_C.emerald : MATH_C.coral}
        fontFamily={MATH_FONT.cn}
        fontSize={15}
        fontWeight={700}
      >
        光标落点
      </text>

      {/* 双成分分解弧线 */}
      {showDecomp && (
        <g>
          <line x1={cx} y1={cy} x2={xsx} y2={xsy} stroke={MATH_C.cyan} strokeWidth={3.2} strokeLinecap="round" />
          <circle cx={xsx} cy={xsy} r={5} fill={MATH_C.cyan} />
          <text x={xsx - 52} y={xsy - 12} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={14} fontWeight={700}>
            自动校准
          </text>
          {Math.abs(xfDeg) > 1 && (
            <g>
              <line
                x1={xsx}
                y1={xsy}
                x2={hx}
                y2={hy}
                stroke={MATH_C.amber}
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              <text x={(xsx + hx) / 2 - 58} y={(xsy + hy) / 2 - 10} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={14} fontWeight={700}>
                主动偏瞄
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
};

export const Episode: React.FC = () => {
  const { shot, u, exitU, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  // ==================== S01: 开篇靶心偏转与回归 ====================
  if (sid === 'S01') {
    const pRot = cueWindow(shot, u, 'rotate', 0.34, easeEO, 0.25);
    const pHit = cueWindow(shot, u, 'hit', 0.36, easeEO, 0.65);
    const handDeg = lerp(0, -45, pHit);
    const cursorDeg = lerp(0, 45, pRot) + handDeg;

    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · CURSOR ROTATION" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 12 }}>
              <SplitMaskText
                text="光标歪了却打中靶心，大脑到底做了什么？"
                u={sub(u, 0, 0.34, easeEO)}
                fontSize={40}
                fontWeight={800}
                color={MATH_C.text}
              />
            </div>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={900} height={600} viewBox="0 0 900 600" style={{ overflow: 'visible' }}>
                <PolarTargetRig
                  cx={450}
                  cy={360}
                  radius={240}
                  handDeg={handDeg}
                  cursorDeg={cursorDeg}
                  hitGlow={pHit}
                />
                <text x={450} y={54} textAnchor="middle" fill={MATH_C.coral} fontFamily={MATH_FONT.mono} fontSize={22} fontWeight={700} opacity={pRot}>
                  +45° 旋转扰动 → 误差 {Math.round(cursorDeg)}°
                </text>
              </svg>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S02: 自动校准（隐式适应） ====================
  if (sid === 'S02') {
    const pImp = cueWindow(shot, u, 'implicit', 0.42, easeEO, 0.35);
    const xsDeg = lerp(0, -18, pImp);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="02 · IMPLICIT ADAPTATION">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.44}
            left={
              <FormulaBlock
                fontSize={30}
                variant="frameless"
                lines={[
                  {
                    label: '自动校准',
                    latex: String.raw`\color{#38BDF8}{x_{s,t+1}} = A_s\,x_{s,t} + B_s\,e_t`,
                    accent: MATH_C.cyan,
                    active: true,
                  },
                ]}
                legend={[
                  { symbol: 'x_s', meaning: '隐式适应', color: MATH_C.cyan },
                  { symbol: '特点', meaning: '悄悄改写映射', color: MATH_C.muted },
                ]}
              />
            }
            right={
              <svg width={760} height={580} viewBox="0 0 760 580" style={{ overflow: 'visible' }}>
                <PolarTargetRig
                  cx={380}
                  cy={350}
                  radius={230}
                  handDeg={xsDeg}
                  cursorDeg={45 + xsDeg}
                  xsDeg={xsDeg}
                  showDecomp
                />
              </svg>
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S03: 有意识偏瞄（显式策略叠加） ====================
  if (sid === 'S03') {
    const pAim = cueWindow(shot, u, 'aim', 0.44, easeEO, 0.48);
    const xsDeg = -18;
    const xfDeg = lerp(0, -27, pAim);
    const handDeg = xsDeg + xfDeg;

    return (
      <DarkBoardStage timeline={timeline} eyebrow="03 · EXPLICIT STRATEGY">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.44}
            left={
              <FormulaBlock
                fontSize={30}
                variant="frameless"
                lines={[
                  {
                    label: '自动校准',
                    latex: String.raw`\color{#38BDF8}{x_s} = -18^\circ`,
                    accent: MATH_C.cyan,
                  },
                  {
                    label: '有意识偏瞄',
                    latex: String.raw`\color{#FBBF24}{x_f} = -27^\circ`,
                    accent: MATH_C.amber,
                    active: true,
                  },
                  {
                    label: '叠加输出',
                    latex: String.raw`\hat{y} = \color{#38BDF8}{x_s} + \color{#FBBF24}{x_f} = -45^\circ`,
                    accent: MATH_C.emerald,
                    reveal: sub(u, 0.35, 0.75, easeEO),
                  },
                ]}
              />
            }
            right={
              <svg width={760} height={580} viewBox="0 0 760 580" style={{ overflow: 'visible' }}>
                <PolarTargetRig
                  cx={380}
                  cy={350}
                  radius={230}
                  handDeg={handDeg}
                  cursorDeg={45 + handDeg}
                  xsDeg={xsDeg}
                  xfDeg={xfDeg}
                  showDecomp
                  hitGlow={pAim}
                />
              </svg>
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S04: 同果不同因 & 彼此抵消 ====================
  if (sid === 'S04') {
    const pMix = cueWindow(shot, u, 'mix', 0.36, easeEO, 0.2);
    const pCancel = cueWindow(shot, u, 'cancel', 0.38, easeEO, 0.65);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="04 · SAME OUTPUT, DIFFERENT CAUSE">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 36 }}>
              {/* 组合 A：强偏瞄 + 弱校准 */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: pMix }}>
                <svg width={380} height={340} viewBox="0 0 380 340" style={{ overflow: 'visible' }}>
                  <PolarTargetRig cx={190} cy={210} radius={140} handDeg={-45} cursorDeg={0} xsDeg={-8} xfDeg={-37} showDecomp hitGlow={1} />
                </svg>
                <span style={{ fontFamily: MATH_FONT.mono, fontSize: 20, color: MATH_C.amber, fontWeight: 700 }}>
                  强偏瞄 + 弱校准 = 0°
                </span>
              </div>

              {/* 组合 B：强校准 + 弱偏瞄 */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: pMix }}>
                <svg width={380} height={340} viewBox="0 0 380 340" style={{ overflow: 'visible' }}>
                  <PolarTargetRig cx={190} cy={210} radius={140} handDeg={-45} cursorDeg={0} xsDeg={-37} xfDeg={-8} showDecomp hitGlow={1} />
                </svg>
                <span style={{ fontFamily: MATH_FONT.mono, fontSize: 20, color: MATH_C.cyan, fontWeight: 700 }}>
                  强校准 + 弱偏瞄 = 0°
                </span>
              </div>

              {/* 组合 C：正负抵消 */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: lerp(0.18, 1, pCancel) }}>
                <svg width={380} height={340} viewBox="0 0 380 340" style={{ overflow: 'visible' }}>
                  <PolarTargetRig cx={190} cy={210} radius={140} handDeg={0} cursorDeg={0} xsDeg={-25} xfDeg={25} showDecomp hitGlow={pCancel} />
                </svg>
                <RoughAnnotation type="underline" u={pCancel} color={MATH_C.coral} padding={4}>
                  <span style={{ fontFamily: MATH_FONT.mono, fontSize: 20, color: MATH_C.coral, fontWeight: 700 }}>
                    正负抵消 = 0°
                  </span>
                </RoughAnnotation>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S05: 计算认知模型逐试次对账 ====================
  if (sid === 'S05') {
    const pRule = cueWindow(shot, u, 'rule', 0.36, easeEO, 0.35);
    const pFit = cueWindow(shot, u, 'fit', 0.42, easeEO, 0.65);

    return (
      <DarkBoardStage timeline={timeline} eyebrow="05 · COMPUTATIONAL MODEL">
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.42}
            left={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                <FormulaBlock
                  fontSize={29}
                  variant="frameless"
                  lines={[
                    {
                      label: '逐试次更新',
                      latex: String.raw`x_{t+1} = A\,x_t + B\,e_t`,
                      accent: MATH_C.cyan,
                      active: pRule > 0.2,
                    },
                    {
                      label: '预测与对账',
                      latex: String.raw`\hat{y}_t = x_{s,t} + x_{f,t}`,
                      accent: MATH_C.emerald,
                      active: pFit > 0.2,
                    },
                  ]}
                />
                <svg width={440} height={70} viewBox="0 0 440 70" style={{ overflow: 'visible' }}>
                  <text x={0} y={38} fill={MATH_C.coral} fontFamily={MATH_FONT.cn} fontSize={18} fontWeight={700}>
                    本次误差
                  </text>
                  <SignalBeam d="M 88 32 L 220 32" u={idlePhase} color={MATH_C.cyan} strokeWidth={3} repeat />
                  <text x={236} y={38} fill={MATH_C.emerald} fontFamily={MATH_FONT.cn} fontSize={18} fontWeight={700}>
                    预测下一题
                  </text>
                </svg>
              </div>
            }
            right={
              <CoordinatePlane
                width={960}
                height={620}
                xDomain={[1, 60]}
                yDomain={[-5, 50]}
                xTicks={[1, 10, 30, 50, 60]}
                yTicks={[0, 15, 30, 45]}
                xLabel="Trial (TN)"
                yLabel="Compensated (°)"
                bands={[
                  { from: 1, to: 10, label: 'Base', color: '#64748B', opacity: 0.08 },
                  { from: 11, to: 60, label: '+45°', color: MATH_C.cyan, opacity: 0.08 },
                ]}
                curves={[
                  {
                    id: 'data',
                    label: '实测曲线',
                    points: SIM.dataPts,
                    color: 'rgba(241,245,249,0.45)',
                    strokeWidth: 2.5,
                    dashed: true,
                    progress: sub(u, 0.05, 0.65, easeEO),
                  },
                  {
                    id: 'model',
                    label: '模型预测',
                    points: SIM.modelPts,
                    color: MATH_C.emerald,
                    strokeWidth: 4,
                    glow: true,
                    progress: lerp(0.15, 1, pFit),
                  },
                ]}
                valueTracker={{
                  x: lerp(8, 56, pFit),
                  label: 'ŷ',
                  showTangent: false,
                  curveIndex: 1,
                }}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  // ==================== S06: 科学边界收束 ====================
  const pLatent = cueWindow(shot, u, 'latent', 0.36, easeEO, 0.38);
  const pBound = cueWindow(shot, u, 'boundary', 0.38, easeEO, 0.72);

  return (
    <DarkBoardStage timeline={timeline} eyebrow="06 · MODEL BOUNDARY">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText
              text={'模型参数 = 行为过程潜变量\n≠ 直接测得脑区神经电活动'}
              u={sub(u, 0, 0.36, easeEO)}
              fontSize={38}
              fontWeight={800}
              lineHeight={1.3}
            />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={1200} height={320} viewBox="0 0 1200 320" style={{ overflow: 'visible' }}>
              <SplitPair
                progress={clamp(pLatent + pBound * 0.2, 0, 1)}
                distance={28}
                left={
                  <g transform="translate(140, 140)">
                    <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={32} fontWeight={800}>
                      行为过程潜变量
                    </text>
                    <text x={0} y={48} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      由外显试次曲线反推，检验理论假说
                    </text>
                  </g>
                }
                right={
                  <g transform="translate(720, 140)">
                    <text x={0} y={0} fill={MATH_C.coral} fontFamily={MATH_FONT.cn} fontSize={32} fontWeight={800}>
                      直接脑区测量
                    </text>
                    <text x={0} y={48} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      需神经成像或电生理实验直接验证
                    </text>
                  </g>
                }
              />
              <line x1={600} y1={70} x2={600} y2={230} stroke={MATH_C.hairline} strokeWidth={2} strokeDasharray="6 6" opacity={pBound} />
            </svg>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
