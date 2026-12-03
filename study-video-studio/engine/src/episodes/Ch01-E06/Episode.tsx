import React from 'react';
import { lerp } from '../../lib/anim';
import { useElasticTimeline, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, NumberTicker, RoughAnnotation, SplitMaskText, easeEO } from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import { BarGrowChart, StepFlow } from '../../annot';
import { DarkBoardStage, MATH_C, MATH_FONT, FormulaBlock, CoordinatePlane, DistributionPlot } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

const DATA_PTS: Array<[number, number]> = Array.from({ length: 40 }, (_, i) => {
  const x = i + 1;
  const base = 42 * (1 - Math.exp(-x / 12));
  const noise = Math.sin(x * 1.4) * 2.1 + (x === 24 ? 32 : 0);
  return [x, base + noise];
});
const TRUE_PTS: Array<[number, number]> = Array.from({ length: 40 }, (_, i) => [i + 1, 42 * (1 - Math.exp(-(i + 1) / 12))]);
const GAUSS_BIASED: Array<[number, number]> = Array.from({ length: 40 }, (_, i) => [i + 1, 49 * (1 - Math.exp(-(i + 1) / 11))]);

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01' || sid === 'S02' || sid === 'S03') {
    const pFit = sid === 'S01' ? 0.25 : sid === 'S02' ? lerp(0.25, 0.7, sub(u, 0.1, 0.85, easeEO)) : lerp(0.7, 1, sub(u, 0.1, 0.85, easeEO));
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · MLE & NLL`} showOpeningBadge={sid === 'S01'}>
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            {sid === 'S01' && (
              <div style={{ marginBottom: 14 }}>
                <SplitMaskText text="找最不吃惊的参数：厚尾似然与复杂度门票" u={sub(u, 0, 0.34, easeEO)} fontSize={38} fontWeight={800} />
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
              <NumberTicker from={420} to={138} u={pFit} decimals={1} prefix="总吃惊度 NLL = " fontSize={24} fontWeight={800} color={MATH_C.cyan} />
            </div>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1680}
                height={600}
                xDomain={[1, 40]}
                yDomain={[-5, 78]}
                xTicks={[1, 10, 20, 30, 40]}
                yTicks={[0, 20, 40, 60]}
                xLabel="Trial"
                yLabel="Angle (°)"
                curves={[
                  { id: 'data', label: '实测含毛刺', points: DATA_PTS, color: 'rgba(241,245,249,0.45)', strokeWidth: 2.5, dashed: true, progress: 1 },
                  { id: 'fit', label: 'MLE 拟合', points: TRUE_PTS, color: MATH_C.cyan, strokeWidth: 4, glow: true, progress: pFit },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S04' || sid === 'S05') {
    const pT = sid === 'S05' ? sub(u, 0.12, 0.8, easeEO) : 0;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · ROBUST STUDENT-T`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.42}
            left={
              <FormulaBlock
                fontSize={27}
                variant="frameless"
                lines={[
                  { label: '高斯 · 平方重罚', latex: String.raw`-\log\mathcal{N} \propto \color{#FB7185}{\frac{(x-\mu)^2}{2\sigma^2}}`, accent: MATH_C.coral, active: sid === 'S04' },
                  { label: 't5 · 对数减震', latex: String.raw`-\log t_5 \propto 3\ln\!\left(1 + \color{#38BDF8}{\frac{(x-\mu)^2}{5\sigma^2}}\right)`, accent: MATH_C.cyan, active: sid === 'S05' },
                ]}
              />
            }
            right={
              <DistributionPlot
                width={940}
                height={560}
                xDomain={[-6, 6]}
                xLabel="(y - ŷ) / σ"
                yLabel="Density"
                curves={[
                  { id: 'g', label: '高斯分布', color: MATH_C.coral, kind: 'gaussian', sigma: 1, dashed: true, progress: 1 },
                  { id: 't5', label: 'Student-t', color: MATH_C.cyan, kind: 'student_t', sigma: 1, df: 5, fillOpacity: 0.18, progress: pT },
                ]}
                markers={[{ x: 4.8, label: '+50° 手滑', color: MATH_C.amber, progress: 1 }]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S06') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow="06 · MASKING BEFORE FITTING">
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <StepFlow
                progress={sub(u, 0.1, 0.85, easeEO)}
                steps={[
                  { title: '1. 数据掩码质检', desc: '先剔除抢跑/发呆坏试次', color: MATH_C.amber },
                  { title: '2. Student-t 稳健拟合', desc: '对偶发毛刺温和降权', color: MATH_C.cyan },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S07' || sid === 'S08' || sid === 'S09' || sid === 'S10') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · AIC, BIC & SAME DATA`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.48}
            left={
              <FormulaBlock
                fontSize={28}
                variant="frameless"
                lines={[
                  { label: 'AIC 准则', latex: String.raw`\text{AIC} = 2k + 2\cdot\text{NLL}`, accent: MATH_C.cyan, active: sid === 'S08' },
                  { label: 'BIC 准则（门票更贵）', latex: String.raw`\text{BIC} = \color{#FBBF24}{k\ln(N_{\text{obs}})} + 2\cdot\text{NLL}`, accent: MATH_C.amber, active: sid === 'S09' },
                ]}
                legend={[
                  { symbol: 'k', meaning: '自由参数个数', color: MATH_C.amber },
                  { symbol: 'N_obs', meaning: '统一考卷数据条数（含基础 RT）', color: MATH_C.emerald },
                ]}
              />
            }
            right={
              <CoordinatePlane
                width={880}
                height={580}
                xDomain={[1, 40]}
                yDomain={[0, 60]}
                xTicks={[1, 20, 40]}
                yTicks={[0, 20, 40, 60]}
                xLabel="Trial"
                yLabel="Fit"
                curves={[
                  { id: 'true', label: '简洁模型', points: TRUE_PTS, color: MATH_C.cyan, strokeWidth: 4, progress: 1 },
                  { id: 'over', label: '高自由度拉偏', points: GAUSS_BIASED, color: MATH_C.coral, strokeWidth: 3.2, dashed: true, progress: 1 },
                ]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S11' || sid === 'S12') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`1${sid === 'S11' ? '1' : '2'} · GROUP RFX-BMS (PXP)`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
                <div style={{ fontFamily: MATH_FONT.cn, fontSize: 26, fontWeight: 700, color: MATH_C.text }}>
                  {sid === 'S11' ? '固定效应总分易被极端个体绑架' : '随机效应保护超越概率 PXP'}
                </div>
                <BarGrowChart
                  progress={sub(u, 0.12, 0.82, easeEO)}
                  width={920}
                  height={460}
                  maxValue={1.0}
                  data={[
                  { label: 'SPE 双系统', value: sid === 'S11' ? 0.62 : 0.99, color: MATH_C.cyan },
                  { label: 'TE 竞争', value: sid === 'S11' ? 0.31 : 0.01, color: MATH_C.coral },
                  { label: '单系统基线', value: 0.07, color: MATH_C.muted },
                  ]}
                />
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  return (
    <DarkBoardStage timeline={timeline} eyebrow="13 · ROBUST PIPELINE">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 28 }}>
            <SplitMaskText text={'先掩码质检，再厚尾拟合\n同卷扣费，PXP 群体裁决'} u={sub(u, 0, 0.36, easeEO)} fontSize={40} fontWeight={800} lineHeight={1.3} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <RoughAnnotation type="underline" u={sub(u, 0.25, 0.8, easeEO)} color={MATH_C.emerald} padding={8}>
              <span style={{ fontFamily: MATH_FONT.cn, fontSize: 24, color: MATH_C.emerald, fontWeight: 700 }}>
                稳健拟合与公平比较缺一不可
              </span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
