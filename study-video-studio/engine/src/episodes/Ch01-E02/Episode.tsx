import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, CameraRig, RoughAnnotation, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame } from '../../layouts';
import { DarkBoardStage, MATH_C, MATH_FONT, CoordinatePlane, type PhaseBand } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

function sim120(As: number, Bs: number, Af: number, Bf: number, lam: number) {
  const ys: Array<[number, number]> = [];
  const xsArr: Array<[number, number]> = [];
  let xs = 0;
  let xf = 0;
  for (let t = 0; t < 120; t++) {
    const tn = t + 1;
    const isNoFb = (t >= 84 && t < 90) || (t >= 114 && t < 120);
    const rot = t >= 30 && t < 84 ? 45 : t >= 90 && t < 114 ? -45 : 0;
    ys.push([tn, isNoFb ? xs : xs + xf]);
    xsArr.push([tn, xs]);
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
  return { ys, xsArr };
}

const SPE = sim120(0.99, 0.011, 0.919, 0.297, 0.0);
const TE = sim120(0.99, 0.0363, 0.919, 0.297, 1.0);

const BANDS: PhaseBand[] = [
  { from: 1, to: 30, label: 'Base 0°', color: '#64748B', opacity: 0.07 },
  { from: 31, to: 84, label: 'A +45°', color: MATH_C.cyan, opacity: 0.07 },
  { from: 85, to: 90, label: 'No-FB1', color: MATH_C.amber, opacity: 0.16 },
  { from: 91, to: 114, label: 'B -45°', color: MATH_C.coral, opacity: 0.09 },
  { from: 115, to: 120, label: 'No-FB2', color: MATH_C.amber, opacity: 0.22 },
];

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01') {
    const p1 = sub(u, 0.05, 0.85, easeEO);
    return (
      <DarkBoardStage timeline={timeline} eyebrow="01 · SINGLE-PHASE AMBIGUITY" showOpeningBadge>
        <CameraCut enterU={sub(u, 0, 0.2, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ marginBottom: 14 }}>
              <SplitMaskText text="120 题五阶段：两把逼出隐藏记忆的解剖刀" u={sub(u, 0, 0.34, easeEO)} fontSize={38} fontWeight={800} />
            </div>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1700}
                height={640}
                xDomain={[1, 84]}
                yDomain={[-5, 48]}
                xTicks={[1, 30, 60, 84]}
                yTicks={[0, 15, 30, 45]}
                xLabel="Trial (TN 1–84)"
                yLabel="Hand Angle (°)"
                bands={BANDS.slice(0, 2)}
                curves={[
                  { id: 'spe', label: '假说 A', points: SPE.ys.slice(0, 84), color: MATH_C.cyan, strokeWidth: 4, progress: p1 },
                  { id: 'te', label: '假说 B', points: TE.ys.slice(0, 84), color: MATH_C.coral, strokeWidth: 3.2, dashed: true, progress: p1 },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S02' || sid === 'S03' || sid === 'S04' || sid === 'S05' || sid === 'S06' || sid === 'S07') {
    const progMap: Record<string, [number, number]> = {
      S02: [0.02, 0.25],
      S03: [0.25, 0.70],
      S04: [0.70, 0.75],
      S05: [0.75, 0.75],
      S06: [0.75, 0.95],
      S07: [0.95, 1.0],
    };
    const [pStart, pEnd] = progMap[sid];
    const prog = lerp(pStart, pEnd, sub(u, 0.06, 0.86, easeEO));
    const zoomU = sid === 'S07' ? cueWindow(shot, u, 'c1', 0.42, easeEO, 0.35) : 0;
    const isNoFb1 = sid === 'S04' || sid === 'S05';

    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · FIVE-PHASE PARADIGM`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CameraRig
                u={zoomU}
                fromZoom={1}
                zoom={sid === 'S07' ? 1.42 : 1}
                focusX={0.86}
                focusY={0.55}
                style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <CoordinatePlane
                  width={1720}
                  height={690}
                  xDomain={[1, 120]}
                  yDomain={[-50, 52]}
                  xTicks={[1, 30, 85, 91, 115, 120]}
                  yTicks={[-45, -20, 0, 20, 45]}
                  xLabel="Trial (TN)"
                  yLabel="Hand Angle (°)"
                  bands={BANDS}
                  curves={[
                    { id: 'spe-y', label: 'SPE 模型', points: SPE.ys, color: MATH_C.cyan, strokeWidth: 4, glow: true, progress: prog },
                    { id: 'te-y', label: 'TE 模型', points: TE.ys, color: MATH_C.coral, strokeWidth: 3.4, dashed: true, progress: prog },
                  ]}
                  annotations={[
                    ...(isNoFb1
                      ? [
                          {
                            x: 87,
                            y: SPE.xsArr[86][1],
                            text: '适应后效',
                            color: MATH_C.amber,
                            dx: -155,
                            dy: -68,
                            progress: sub(u, 0.2, 0.7, easeEO),
                          },
                        ]
                      : []),
                    ...(sid === 'S07'
                      ? [
                          {
                            x: 117,
                            y: SPE.xsArr[116][1],
                            text: '拉出落差',
                            color: MATH_C.emerald,
                            dx: -165,
                            dy: -75,
                            progress: sub(u, 0.3, 0.8, easeEO),
                          },
                        ]
                      : []),
                  ]}
                />
              </CameraRig>
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  const p1 = cueWindow(shot, u, 'c1', 0.35, easeEO, 0.35);
  const p2 = cueWindow(shot, u, 'c2', 0.35, easeEO, 0.72);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="08 · READ & INDEX RULE">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={72} paddingBottom={146}>
          <div style={{ marginBottom: 32 }}>
            <SplitMaskText text={'读图三步：标边界 → 看起伏 → 谈机制'} u={sub(u, 0, 0.35, easeEO)} fontSize={38} fontWeight={800} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={1160} height={280} viewBox="0 0 1160 280" style={{ overflow: 'visible' }}>
              <SplitPair
                progress={clamp(p1 + p2 * 0.2, 0, 1)}
                distance={24}
                left={
                  <g transform="translate(120, 120)">
                    <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.mono} fontSize={34} fontWeight={800}>
                      实验记录：TN 91
                    </text>
                    <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      人类试次编号从 1 起算
                    </text>
                  </g>
                }
                right={
                  <g transform="translate(680, 120)">
                    <text x={0} y={0} fill={MATH_C.amber} fontFamily={MATH_FONT.mono} fontSize={34} fontWeight={800}>
                      代码索引：idx = 90
                    </text>
                    <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                      Python 数组索引从 0 起算
                    </text>
                  </g>
                }
              />
            </svg>
          </div>
          <div style={{ textAlign: 'center', fontFamily: MATH_FONT.cn, fontSize: 20 }}>
            <RoughAnnotation type="underline" u={p2} color={MATH_C.emerald} padding={5}>
              <span style={{ color: MATH_C.emerald, fontWeight: 700 }}>改代码或画边界前先对齐起点</span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
