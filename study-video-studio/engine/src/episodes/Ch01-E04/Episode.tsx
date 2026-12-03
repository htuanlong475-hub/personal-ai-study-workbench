import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, RoughAnnotation, SignalBeam, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame, SplitFormulaVisual } from '../../layouts';
import { DarkBoardStage, MATH_C, MATH_FONT, TexMorph, CoordinatePlane, type PhaseBand } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

function sim120(lam: number, Bs: number) {
  const xsArr: Array<[number, number]> = [];
  let xs = 0;
  let xf = 0;
  for (let t = 0; t < 120; t++) {
    const tn = t + 1;
    const isNoFb = (t >= 84 && t < 90) || (t >= 114 && t < 120);
    const rot = t >= 30 && t < 84 ? 45 : t >= 90 && t < 114 ? -45 : 0;
    xsArr.push([tn, xs]);
    if (isNoFb) {
      xs *= 0.99;
      xf *= 0.919;
    } else {
      const eTask = rot - (xs + xf);
      const eImp = rot - xs - lam * xf;
      xs = 0.99 * xs + Bs * eImp;
      xf = 0.919 * xf + 0.297 * eTask;
    }
  }
  return xsArr;
}

const SPE_XS = sim120(0.0, 0.011);
const TE_XS = sim120(1.0, 0.0363);
const BANDS: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base', color: '#64748B', opacity: 0.06 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.06 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.14 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.08 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.2 },
];

export const Episode: React.FC = () => {
  const { shot, u, exitU, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01') {
    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · ERROR SIGNAL DEBATE" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 28 }}>
              <SplitMaskText text="抢同一份误差，还是各学各的？" u={sub(u, 0, 0.36, easeEO)} fontSize={42} fontWeight={800} />
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={1100} height={320} viewBox="0 0 1100 320" style={{ overflow: 'visible' }}>
                <SplitPair
                  progress={sub(u, 0.22, 0.85, easeEO)}
                  distance={26}
                  left={
                    <g transform="translate(120, 140)">
                      <text x={0} y={0} fill={MATH_C.coral} fontFamily={MATH_FONT.mono} fontSize={34} fontWeight={800}>
                        TE · 误差竞争
                      </text>
                      <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                        参照：靶心 0°
                      </text>
                    </g>
                  }
                  right={
                    <g transform="translate(660, 140)">
                      <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.mono} fontSize={34} fontWeight={800}>
                        SPE · 独立并行
                      </text>
                      <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                        参照：预期瞄准方向
                      </text>
                    </g>
                  }
                />
              </svg>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S02' || sid === 'S03' || sid === 'S04' || sid === 'S05' || sid === 'S06') {
    const isHit = sid === 'S05' || sid === 'S06';
    const aimDeg = isHit ? 45 : 30;
    const cursorDeg = isHit ? 0 : -15;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · TE vs SPE REFERENCE`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 64 }}>
              <svg width={560} height={520} viewBox="0 0 560 520" style={{ overflow: 'visible' }}>
                <circle cx={280} cy={320} r={210} fill="none" stroke={MATH_C.hairline} strokeWidth={1.5} />
                <line x1={280} y1={90} x2={280} y2={340} stroke={MATH_C.hairline} strokeDasharray="5 5" />
                <circle cx={280} cy={110} r={10} fill={isHit ? MATH_C.emerald : 'none'} stroke={MATH_C.white} strokeWidth={2.5} />
                <text x={298} y={116} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={16}>靶心 0°</text>

                {/* 瞄准方向 (+aimDeg) */}
                <line
                  x1={280}
                  y1={320}
                  x2={280 + 195 * Math.sin((aimDeg * Math.PI) / 180)}
                  y2={320 - 195 * Math.cos((aimDeg * Math.PI) / 180)}
                  stroke={MATH_C.amber}
                  strokeWidth={3.5}
                />
                <text x={410} y={180} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={16} fontWeight={700}>
                  瞄准 +{aimDeg}°
                </text>

                {/* 光标落点 (cursorDeg) */}
                <line
                  x1={280}
                  y1={320}
                  x2={280 + 195 * Math.sin((cursorDeg * Math.PI) / 180)}
                  y2={320 - 195 * Math.cos((cursorDeg * Math.PI) / 180)}
                  stroke={isHit ? MATH_C.emerald : MATH_C.coral}
                  strokeWidth={3.5}
                  strokeDasharray="6 5"
                />
                <text x={150} y={140} fill={isHit ? MATH_C.emerald : MATH_C.coral} fontFamily={MATH_FONT.cn} fontSize={16} fontWeight={700}>
                  光标 {cursorDeg}°
                </text>
              </svg>

              <div style={{ width: 560, display: 'flex', flexDirection: 'column', gap: 28 }}>
                <div style={{ borderLeft: `2px solid ${MATH_C.coral}`, paddingLeft: 20, opacity: sid === 'S02' ? 0.35 : 1 }}>
                  <div style={{ fontFamily: MATH_FONT.mono, fontSize: 28, color: MATH_C.coral, fontWeight: 800 }}>
                    TE = {isHit ? '0°（归零）' : '15°'}
                  </div>
                  <div style={{ fontFamily: MATH_FONT.cn, fontSize: 18, color: MATH_C.muted, marginTop: 6 }}>
                    {sid === 'S05' ? '竞争假说下慢系统无误差可吃' : '光标离靶心 0° 的距离'}
                  </div>
                </div>

                <div style={{ borderLeft: `2px solid ${MATH_C.cyan}`, paddingLeft: 20, opacity: sid === 'S02' || sid === 'S03' ? 0.35 : 1 }}>
                  <div style={{ fontFamily: MATH_FONT.mono, fontSize: 28, color: MATH_C.cyan, fontWeight: 800 }}>
                    SPE = 45°（照学不误）
                  </div>
                  <div style={{ fontFamily: MATH_FONT.cn, fontSize: 18, color: MATH_C.muted, marginTop: 6 }}>
                    光标离预期瞄准方向的落差
                  </div>
                </div>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S07' || sid === 'S08' || sid === 'S09' || sid === 'S10') {
    const lam = sid === 'S07' ? sub(u, 0.2, 0.8, easeEO) * 0.5 : sid === 'S08' ? 0 : 1;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · UNIFIED WEIGHT λ`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 48, padding: '0 80px' }}>
              <TexMorph
                from={String.raw`e_{\text{spe}} = r - \color{#38BDF8}{x_s}`}
                to={String.raw`e_{\text{imp}} = r - \color{#38BDF8}{x_s} - \color{#FB7185}{\lambda}\cdot \color{#FBBF24}{x_f}`}
                u={sid === 'S07' ? sub(u, 0.15, 0.75, easeEO) : 1}
                fontSize={44}
                accentColor={lam > 0.5 ? MATH_C.coral : MATH_C.cyan}
                bridgeLabel="统一竞争权重 λ ∈ [0, 1]"
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontFamily: MATH_FONT.mono, fontSize: 24 }}>
                <span style={{ color: MATH_C.cyan }}>λ = 0 (SPE)</span>
                <div style={{ flex: 1, height: 3, position: 'relative', background: `linear-gradient(90deg, ${MATH_C.cyan}, ${MATH_C.coral})` }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: `${(lam * 100).toFixed(1)}%`,
                      top: -7,
                      width: 16,
                      height: 16,
                      marginLeft: -8,
                      borderRadius: 99,
                      background: MATH_C.white,
                    }}
                  />
                </div>
                <span style={{ color: MATH_C.coral }}>λ = 1 (TE)</span>
              </div>

              {sid === 'S10' && (
                <div style={{ textAlign: 'center', fontFamily: MATH_FONT.cn, fontSize: 22, color: MATH_C.amber }}>
                  <RoughAnnotation type="underline" u={sub(u, 0.25, 0.75, easeEO)} color={MATH_C.amber} padding={6}>
                    <span>λ=1 算出 e_imp=0 仅代表本轮不再新增学习量，非实验出错</span>
                  </RoughAnnotation>
                </div>
              )}
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S11' || sid === 'S12') {
    const prog = sid === 'S11' ? lerp(0.55, 0.92, sub(u, 0.1, 0.85, easeEO)) : 1;
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`1${sid === 'S11' ? '1' : '2'} · EMPIRICAL VERDICT`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SplitFormulaVisual
            mode="dark"
            leftRatio={0.38}
            left={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ fontFamily: MATH_FONT.mono, fontSize: 28, color: MATH_C.cyan, fontWeight: 800 }}>
                  大样本偏向 SPE
                </div>
                <svg width={360} height={60} viewBox="0 0 360 60" style={{ overflow: 'visible' }}>
                  <SignalBeam d="M 10 30 L 320 30" u={idlePhase} color={MATH_C.cyan} strokeWidth={3} repeat />
                </svg>
              </div>
            }
            right={
              <CoordinatePlane
                width={1020}
                height={650}
                xDomain={[1, 120]}
                yDomain={[-12, 22]}
                xTicks={[1, 30, 85, 91, 115, 120]}
                yTicks={[-10, 0, 10, 20]}
                xLabel="Trial (TN)"
                yLabel="x_s (°)"
                bands={BANDS}
                curves={[
                  { id: 'spe', label: 'SPE (λ=0)', points: SPE_XS, color: MATH_C.cyan, strokeWidth: 4.2, glow: true, progress: prog },
                  { id: 'te', label: 'TE (λ=1)', points: TE_XS, color: MATH_C.coral, strokeWidth: 3.4, dashed: true, progress: prog },
                ]}
              />
            }
          />
        </CameraCut>
      </DarkBoardStage>
    );
  }

  const pEnd = sub(u, 0.2, 0.75, easeEO);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="13 · EVIDENCE BOUNDARY">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText text={'模型胜出 = 当前数据与评分下的证据权重\n≠ 某块脑区的直接神经因果证明'} u={sub(u, 0, 0.36, easeEO)} fontSize={36} fontWeight={800} lineHeight={1.3} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <RoughAnnotation type="underline" u={pEnd} color={MATH_C.emerald} padding={8}>
              <span style={{ fontFamily: MATH_FONT.cn, fontSize: 24, color: MATH_C.emerald, fontWeight: 700 }}>
                严格区分行为模型证据与神经因果验证
              </span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
