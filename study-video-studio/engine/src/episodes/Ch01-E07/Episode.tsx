import React from 'react';
import { lerp } from '../../lib/anim';
import { useElasticTimeline, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, CameraRig, RoughAnnotation, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import { StepFlow } from '../../annot';
import { DarkBoardStage, MATH_C, MATH_FONT, FormulaBlock, CoordinatePlane, MatrixGrid, type PhaseBand } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

const REAL_PTS: Array<[number, number]> = Array.from({ length: 120 }, (_, i) => {
  const tn = i + 1;
  const v = i < 30 ? 0 : i < 84 ? 40 * (1 - Math.exp(-(i - 30) / 14)) : i < 90 ? 14 : i < 114 ? -36 * (1 - Math.exp(-(i - 90) / 10)) + 14 * Math.exp(-(i - 90) / 8) : -5;
  return [tn, v];
});
const PPC_PTS: Array<[number, number]> = REAL_PTS.map(([tn, v]) => [tn, tn >= 91 && tn <= 99 ? v + 4.5 : v]);
const BANDS: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base', color: '#64748B', opacity: 0.06 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.06 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.14 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.08 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.2 },
];

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · THREE VALIDATION GATES" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 26 }}>
              <SplitMaskText text="拿了第一还不算完：模型验证三道大体检" u={sub(u, 0, 0.35, easeEO)} fontSize={38} fontWeight={800} />
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <StepFlow
                progress={sub(u, 0.2, 0.88, easeEO)}
                steps={[
                  { title: '1. 参数恢复', desc: '尺子准不准', color: MATH_C.cyan },
                  { title: '2. 模型恢复', desc: '裁判偏不偏心', color: MATH_C.amber },
                  { title: '3. 后验预测检验 PPC', desc: '买家秀像不像真人', color: MATH_C.emerald },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S02' || sid === 'S03') {
    const diag: Array<[number, number]> = [[0, 0], [1, 1]];
    const scatter: Array<[number, number]> = Array.from({ length: 18 }, (_, i) => {
      const t = (i + 1) / 19;
      const err = sid === 'S02' ? Math.sin(i * 2.1) * 0.04 : Math.sin(i * 2.1) * 0.24;
      return [t, Math.max(0.05, Math.min(0.95, t + err))];
    });
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · PARAMETER RECOVERY`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1080}
                height={620}
                xDomain={[0, 1]}
                yDomain={[0, 1]}
                xTicks={[0, 0.5, 1]}
                yTicks={[0, 0.5, 1]}
                xLabel="True Parameter"
                yLabel="Recovered"
                curves={[
                  { id: 'ideal', label: '理想对角线', points: diag, color: MATH_C.hairline, strokeWidth: 2, dashed: true, progress: 1 },
                  { id: 'rec', label: sid === 'S02' ? '收敛良好' : '散乱失准', points: scatter, color: sid === 'S02' ? MATH_C.cyan : MATH_C.coral, strokeWidth: 3.6, progress: sub(u, 0.1, 0.85, easeEO) },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S04' || sid === 'S05') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · MODEL RECOVERY`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MatrixGrid
                title="模型恢复混淆矩阵（对角线命中）"
                values={[
                  ['0.94', '0.04', '0.02'],
                  ['0.03', '0.93', '0.04'],
                  ['0.01', '0.03', '0.96'],
                ]}
                highlightCells={[[0, 0], [1, 1], [2, 2]]}
                progress={sub(u, 0.1, 0.82, easeEO)}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S06' || sid === 'S07') {
    const zoomU = sid === 'S07' ? sub(u, 0.15, 0.78, easeEO) : 0;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · POSTERIOR PREDICTIVE CHECK`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CameraRig u={zoomU} fromZoom={1} zoom={1.45} focusX={0.78} focusY={0.55} style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CoordinatePlane
                  width={1700}
                  height={660}
                  xDomain={[1, 120]}
                  yDomain={[-45, 48]}
                  xTicks={[1, 30, 85, 91, 115, 120]}
                  yTicks={[-40, 0, 20, 40]}
                  xLabel="Trial (TN)"
                  yLabel="Angle (°)"
                  bands={BANDS}
                  curves={[
                    { id: 'real', label: '实测数据', points: REAL_PTS, color: MATH_C.white, strokeWidth: 3.4, progress: 1 },
                    { id: 'ppc', label: 'PPC 仿真', points: PPC_PTS, color: MATH_C.emerald, strokeWidth: 3.6, dashed: true, progress: sub(u, 0.1, 0.85, easeEO) },
                  ]}
                  annotations={sid === 'S07' ? [{ x: 95, y: 12, text: '局部残差 → 改模起点', color: MATH_C.amber, dx: -160, dy: -70, progress: sub(u, 0.3, 0.85, easeEO) }] : []}
                />
              </CameraRig>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S08' || sid === 'S09' || sid === 'S10') {
    const ridgePts: Array<[number, number]> = Array.from({ length: 20 }, (_, i) => {
      const a = 0.96 + i * 0.0018;
      return [a, 1.2 * (1 - a)];
    });
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · STEADY-STATE RIDGE`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.44}
            left={
              <FormulaBlock
                fontSize={30}
                variant="frameless"
                lines={[
                  { label: '稳态脊线', latex: String.raw`x_{s,\infty} \propto \color{#38BDF8}{\frac{B_s}{1 - A_s}}`, accent: MATH_C.cyan, active: true },
                ]}
                legend={[
                  { symbol: '单参数', meaning: '易耦合打架，恢复不稳定', color: MATH_C.coral },
                  { symbol: '复合后效', meaning: '恢复极稳，作核心个体指标', color: MATH_C.emerald },
                ]}
              />
            }
            right={
              <CoordinatePlane
                width={940}
                height={580}
                xDomain={[0.955, 0.998]}
                yDomain={[0, 0.06]}
                xTicks={[0.96, 0.975, 0.99]}
                yTicks={[0.01, 0.03, 0.05]}
                xLabel="A_s"
                yLabel="B_s"
                curves={[{ id: 'ridge', label: '等稳态脊线', points: ridgePts, color: MATH_C.amber, strokeWidth: 4.5, glow: true, progress: sub(u, 0.1, 0.85, easeEO) }]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  const pEnd = sub(u, 0.2, 0.78, easeEO);
  return (
    <DarkBoardStage timeline={timeline} eyebrow={`${sid === 'S11' ? '11' : sid === 'S12' ? '12' : '13'} · GROUP EVIDENCE BOUNDARY`}>
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText text={'千人群体复现抵消噪声\n群体偏好 ≠ 每个个体百分百如此'} u={sub(u, 0, 0.36, easeEO)} fontSize={38} fontWeight={800} lineHeight={1.3} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={1100} height={220} viewBox="0 0 1100 220" style={{ overflow: 'visible' }}>
              <SplitPair
                progress={pEnd}
                distance={24}
                left={
                  <g transform="translate(140, 100)">
                    <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      三关体检全绿
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      如实报告局部残差
                    </text>
                  </g>
                }
                right={
                  <g transform="translate(660, 100)">
                    <text x={0} y={0} fill={MATH_C.emerald} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      守住群体外推边界
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      个体异质性始终存在
                    </text>
                  </g>
                }
              />
            </svg>
          </div>
          <div style={{ textAlign: 'center' }}>
            <RoughAnnotation type="underline" u={pEnd} color={MATH_C.emerald} padding={5}>
              <span style={{ fontFamily: MATH_FONT.cn, fontSize: 22, color: MATH_C.emerald, fontWeight: 700 }}>
                尺子 · 裁判 · 买家秀 三关缺一不可
              </span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
