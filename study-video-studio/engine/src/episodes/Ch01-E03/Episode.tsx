import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, RoughAnnotation, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import { DarkBoardStage, MATH_C, MATH_FONT, FormulaBlock, CoordinatePlane, type PhaseBand } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

function simSSM() {
  const ys: Array<[number, number]> = [];
  const xsArr: Array<[number, number]> = [];
  const xfArr: Array<[number, number]> = [];
  let xs = 0;
  let xf = 0;
  for (let t = 0; t < 120; t++) {
    const tn = t + 1;
    const isNoFb = (t >= 84 && t < 90) || (t >= 114 && t < 120);
    const rot = t >= 30 && t < 84 ? 45 : t >= 90 && t < 114 ? -45 : 0;
    ys.push([tn, isNoFb ? xs : xs + xf]);
    xsArr.push([tn, xs]);
    xfArr.push([tn, isNoFb ? 0 : xf]);
    if (isNoFb) {
      xs = 0.99 * xs;
      xf = 0.919 * xf;
    } else {
      const eTask = rot - (xs + xf);
      xs = 0.99 * xs + 0.011 * (rot - xs);
      xf = 0.919 * xf + 0.297 * eTask;
    }
  }
  return { ys, xsArr, xfArr };
}

const SIM = simSSM();
const BANDS: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base', color: '#64748B', opacity: 0.06 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.06 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.16 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.08 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.2 },
];

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · DUAL-STATE SSM" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 14 }}>
              <SplitMaskText text="慢工匠与快军师：双系统状态空间模型" u={sub(u, 0, 0.34, easeEO)} fontSize={40} fontWeight={800} />
            </div>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1700}
                height={640}
                xDomain={[1, 120]}
                yDomain={[-50, 52]}
                xTicks={[1, 30, 85, 91, 115, 120]}
                yTicks={[-45, 0, 20, 45]}
                xLabel="Trial (TN)"
                yLabel="State (°)"
                bands={BANDS}
                curves={[
                  { id: 'xs', label: '慢系统 x_s', points: SIM.xsArr, color: MATH_C.cyan, strokeWidth: 4, glow: true, progress: sub(u, 0.1, 0.85, easeEO) },
                  { id: 'xf', label: '快系统 x_f', points: SIM.xfArr, color: MATH_C.amber, strokeWidth: 3.4, progress: sub(u, 0.25, 0.9, easeEO) },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S02' || sid === 'S03' || sid === 'S04' || sid === 'S05' || sid === 'S06' || sid === 'S07') {
    const showSlow = sid !== 'S03' || u > 0;
    const showFast = sid !== 'S02';
    const highlightA = sid === 'S05';
    const highlightB = sid === 'S06';
    const isNoFb = sid === 'S07';

    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · RECURRENCE & KNOBS`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.44}
            left={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <FormulaBlock
                  fontSize={29}
                  variant="frameless"
                  lines={[
                    {
                      label: '统一递推',
                      latex: String.raw`x_{t+1} = \color{#38BDF8}{A}\,x_t + \color{#FBBF24}{B}\,e_t`,
                      accent: MATH_C.white,
                      active: sid === 'S04',
                    },
                    {
                      label: '慢工匠 x_s',
                      latex: String.raw`\color{#38BDF8}{x_{s,t+1}} = \color{#38BDF8}{A_s}\,x_{s,t} + B_s\,e_{\text{imp},t}`,
                      accent: MATH_C.cyan,
                      active: sid === 'S02' || highlightA,
                    },
                    {
                      label: '快军师 x_f',
                      latex: String.raw`\color{#FBBF24}{x_{f,t+1}} = A_f\,x_{f,t} + \color{#FBBF24}{B_f}\,e_{\text{task},t}`,
                      accent: MATH_C.amber,
                      active: sid === 'S03' || highlightB,
                    },
                  ]}
                  legend={[
                    { symbol: 'A ∈ (0,1)', meaning: '保留率（抗遗忘）', color: MATH_C.cyan },
                    { symbol: 'B', meaning: '学习率（步进幅度）', color: MATH_C.amber },
                  ]}
                />
              </div>
            }
            right={
              <CoordinatePlane
                width={960}
                height={650}
                xDomain={[1, 120]}
                yDomain={[-50, 52]}
                xTicks={[1, 30, 85, 91, 115, 120]}
                yTicks={[-45, 0, 20, 45]}
                xLabel="Trial (TN)"
                yLabel="Angle (°)"
                bands={BANDS}
                curves={[
                  ...(isNoFb
                    ? [{ id: 'y', label: '输出 ŷ', points: SIM.ys, color: MATH_C.white, strokeWidth: 4, glow: true, progress: 1 }]
                    : []),
                  ...(showSlow
                    ? [{ id: 'xs', label: '慢系统 x_s', points: SIM.xsArr, color: MATH_C.cyan, strokeWidth: 4, glow: sid === 'S02' || highlightA, progress: sub(u, 0.05, 0.8, easeEO) }]
                    : []),
                  ...(showFast
                    ? [{ id: 'xf', label: '快系统 x_f', points: SIM.xfArr, color: MATH_C.amber, strokeWidth: 3.4, glow: sid === 'S03' || highlightB, progress: sub(u, 0.1, 0.85, easeEO) }]
                    : []),
                ]}
                valueTracker={{
                  x: lerp(20, isNoFb ? 88 : 112, sub(u, 0.1, 0.85, easeEO)),
                  label: isNoFb ? 'x_s' : 'x_s',
                  showTangent: highlightB,
                  curveIndex: isNoFb ? 1 : 0,
                }}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  const p1 = cueWindow(shot, u, 'c1', 0.35, easeEO, 0.35);
  const p2 = cueWindow(shot, u, 'c2', 0.35, easeEO, 0.72);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="08 · MODEL BOUNDARY">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText text={'A、B 刻画更新节奏\n非成绩高低，更非直接脑电'} u={sub(u, 0, 0.35, easeEO)} fontSize={38} fontWeight={800} lineHeight={1.3} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={1160} height={260} viewBox="0 0 1160 260" style={{ overflow: 'visible' }}>
              <SplitPair
                progress={clamp(p1 + p2 * 0.2, 0, 1)}
                distance={24}
                left={
                  <g transform="translate(130, 110)">
                    <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      无反馈输出 = x_s
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      模型操作简化，非显式瞬间归零
                    </text>
                  </g>
                }
                right={
                  <g transform="translate(680, 110)">
                    <text x={0} y={0} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      过程潜变量 (A, B)
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      须经参数恢复与拟合验证
                    </text>
                  </g>
                }
              />
            </svg>
          </div>
          <div style={{ textAlign: 'center', fontFamily: MATH_FONT.cn, fontSize: 20 }}>
            <RoughAnnotation type="underline" u={p2} color={MATH_C.emerald} padding={5}>
              <span style={{ color: MATH_C.emerald, fontWeight: 700 }}>先验工作假设，再看数据验证</span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
