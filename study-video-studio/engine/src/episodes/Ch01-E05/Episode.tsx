import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, RoughAnnotation, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import { DarkBoardStage, MATH_C, MATH_FONT, FormulaBlock, CoordinatePlane, type PhaseBand } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

function buildRT() {
  const single: Array<[number, number]> = [];
  const dual: Array<[number, number]> = [];
  const vet: Array<[number, number]> = [];
  for (let t = 0; t < 120; t++) {
    const tn = t + 1;
    const base = 0.42 - 0.0004 * t;
    const spikeA = t >= 30 && t < 38 ? 0.16 * Math.exp(-(t - 30) * 0.45) : 0;
    const spikeB = t >= 90 && t < 98 ? 0.19 * Math.exp(-(t - 90) * 0.45) : 0;
    single.push([tn, base + spikeA + spikeB]);
    const inRot = (t >= 30 && t < 84) || (t >= 90 && t < 114);
    dual.push([tn, base + (inRot ? 0.11 : 0) + (t >= 90 && t < 96 ? 0.06 : 0)]);
    vet.push([tn, base + (t >= 90 && t < 94 ? 0.03 : 0)]);
  }
  return { single, dual, vet };
}

const RT = buildRT();
const BANDS: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base', color: '#64748B', opacity: 0.06 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.06 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.12 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.08 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.16 },
];

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01' || sid === 'S02') {
    const p2 = sid === 'S02' ? sub(u, 0.1, 0.85, easeEO) : 1;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · REACTION TIME CLUE`} showOpeningBadge={sid === 'S01'}>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            {sid === 'S01' && (
              <div style={{ marginBottom: 24 }}>
                <SplitMaskText text="出手前愣了零点几秒？反应时揪出“动脑筋”" u={sub(u, 0, 0.36, easeEO)} fontSize={38} fontWeight={800} />
              </div>
            )}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={1120} height={280} viewBox="0 0 1120 280" style={{ overflow: 'visible' }}>
                <line x1={120} y1={140} x2={1000} y2={140} stroke={MATH_C.hairline} strokeWidth={2} />
                <circle cx={220} cy={140} r={10} fill={MATH_C.cyan} />
                <text x={220} y={108} textAnchor="middle" fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700}>
                  看见目标
                </text>
                <rect x={220} y={128} width={lerp(0, 420, p2)} height={24} fill={MATH_C.amber} fillOpacity={0.28} />
                <text x={430} y={104} textAnchor="middle" fill={MATH_C.amber} fontFamily={MATH_FONT.mono} fontSize={22} fontWeight={800} opacity={p2}>
                  反应时 RT（思考耗时）
                </text>
                <circle cx={640} cy={140} r={10} fill={MATH_C.emerald} opacity={p2} />
                <text x={640} y={185} textAnchor="middle" fill={MATH_C.emerald} fontFamily={MATH_FONT.cn} fontSize={20} fontWeight={700} opacity={p2}>
                  开始伸手
                </text>
              </svg>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S03' || sid === 'S04' || sid === 'S05' || sid === 'S06' || sid === 'S07') {
    const showDual = sid === 'S06' || sid === 'S07';
    const showVet = sid === 'S07';
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · CACHE vs ROTATION`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.42}
            left={
              <FormulaBlock
                fontSize={25}
                variant="frameless"
                lines={[
                  {
                    label: '耗时分解',
                    latex: String.raw`\widehat{\text{RT}}_t = b_0 + b_1 t + \color{#FBBF24}{\gamma_{\text{amp}}}|x_{f,t}| + \color{#FB7185}{\gamma_{\text{upd}}}|\Delta x_{f,t}|`,
                    accent: MATH_C.white,
                    active: sid === 'S03',
                  },
                ]}
                legend={[
                  { symbol: 'γ_amp', meaning: '在线心理旋转（双靶抬升）', color: MATH_C.amber },
                  { symbol: 'γ_upd', meaning: '临时改策略卡顿（单靶尖峰）', color: MATH_C.coral },
                ]}
              />
            }
            right={
              <CoordinatePlane
                width={980}
                height={650}
                xDomain={[1, 120]}
                yDomain={[0.3, 0.68]}
                xTicks={[1, 30, 85, 91, 115, 120]}
                yTicks={[0.35, 0.45, 0.55, 0.65]}
                xLabel="Trial (TN)"
                yLabel="RT (s)"
                bands={BANDS}
                curves={[
                  { id: 'single', label: '单靶缓存', points: RT.single, color: MATH_C.cyan, strokeWidth: 3.6, progress: sub(u, 0.05, 0.8, easeEO) },
                  ...(showDual
                    ? [{ id: 'dual', label: '双靶心理旋转', points: RT.dual, color: MATH_C.amber, strokeWidth: 4, glow: sid === 'S06', progress: sub(u, 0.1, 0.85, easeEO) }]
                    : []),
                  ...(showVet
                    ? [{ id: 'vet', label: '复测老手', points: RT.vet, color: MATH_C.emerald, strokeWidth: 3.4, progress: sub(u, 0.15, 0.88, easeEO) }]
                    : []),
                ]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  const pEnd = sub(u, 0.2, 0.78, easeEO);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="08 · BEHAVIORAL CLUE BOUNDARY">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText text={'反应时 = 策略计算的行为线索\n≠ 直接测得某脑区神经活动'} u={sub(u, 0, 0.35, easeEO)} fontSize={38} fontWeight={800} lineHeight={1.3} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={1100} height={240} viewBox="0 0 1100 240" style={{ overflow: 'visible' }}>
              <SplitPair
                progress={pEnd}
                distance={24}
                left={
                  <g transform="translate(120, 100)">
                    <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      单靶：反应缓存复用
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      仅突变处卡顿，后续越打越快
                    </text>
                  </g>
                }
                right={
                  <g transform="translate(650, 100)">
                    <text x={0} y={0} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                      双靶：在线心理旋转
                    </text>
                    <text x={0} y={42} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      缓存失效，偏转阶段整体偏慢
                    </text>
                  </g>
                }
              />
            </svg>
          </div>
          <div style={{ textAlign: 'center', fontFamily: MATH_FONT.cn, fontSize: 20 }}>
            <RoughAnnotation type="underline" u={pEnd} color={MATH_C.emerald} padding={5}>
              <span style={{ color: MATH_C.emerald, fontWeight: 700 }}>手部角度 + 反应时双线索互补</span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
