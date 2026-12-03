import React from 'react';
import { useElasticTimeline, sub, type ElasticTimelineSpec } from '../../stage';
import { CameraCut, RoughAnnotation, SplitMaskText, SplitPair, easeEO } from '../../motion';
import { SafeFrame } from '../../layouts';
import { StepFlow } from '../../annot';
import { DarkBoardStage, MATH_C, MATH_FONT, CoordinatePlane } from '../../packs/math';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

const AGES = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 65, 75, 85, 95];
const EXP_PTS: Array<[number, number]> = AGES.map((a) => [a, a <= 20 ? 22 : Math.max(8, 22 - (a - 20) * 0.22)]);
const IMP_PTS: Array<[number, number]> = AGES.map((a) => [a, a <= 20 ? 12 : a <= 49 ? 12 + (a - 20) * 0.21 : 18.1]);
const TOT_PTS: Array<[number, number]> = AGES.map((a, i) => [a, EXP_PTS[i][1] + IMP_PTS[i][1]]);

export const Episode: React.FC = () => {
  const { shot, u, exitU } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  if (sid === 'S01' || sid === 'S02' || sid === 'S03' || sid === 'S04') {
    const showExp = sid !== 'S01';
    const showImp = sid === 'S03' || sid === 'S04';
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · COMPENSATORY MASKING`} showOpeningBadge={sid === 'S01'}>
        <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={20}>
          <SafeFrame paddingTop={64} paddingBottom={146}>
            {sid === 'S01' && (
              <div style={{ marginBottom: 14 }}>
                <SplitMaskText text="为什么总成绩 40 岁才降？拆开“代偿掩蔽”真相" u={sub(u, 0, 0.34, easeEO)} fontSize={38} fontWeight={800} />
              </div>
            )}
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CoordinatePlane
                width={1700}
                height={640}
                xDomain={[9, 96]}
                yDomain={[5, 42]}
                xTicks={[10, 20, 40, 50, 70, 95]}
                yTicks={[10, 20, 30, 40]}
                xLabel="Age (Years)"
                yLabel="Adaptation (°)"
                bands={[{ from: 20, to: 49, label: '代偿掩蔽期', color: MATH_C.cyan, opacity: showImp ? 0.1 : 0.02 }]}
                curves={[
                  { id: 'tot', label: '总成绩', points: TOT_PTS, color: MATH_C.white, strokeWidth: 4, glow: true, progress: sub(u, 0.06, 0.8, easeEO) },
                  ...(showExp ? [{ id: 'exp', label: '显式策略', points: EXP_PTS, color: MATH_C.amber, strokeWidth: 3.6, progress: sub(u, 0.1, 0.85, easeEO) }] : []),
                  ...(showImp ? [{ id: 'imp', label: '隐式适应', points: IMP_PTS, color: MATH_C.cyan, strokeWidth: 3.6, progress: sub(u, 0.1, 0.85, easeEO) }] : []),
                ]}
                annotations={sid === 'S04' ? [{ x: 49, y: 18.1, text: '平台期后总分下滑', color: MATH_C.coral, dx: 20, dy: -56, progress: sub(u, 0.25, 0.8, easeEO) }] : []}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </DarkBoardStage>
    );
  }

  if (sid === 'S05' || sid === 'S06') {
    const p = sub(u, 0.15, 0.82, easeEO);
    return (
      <DarkBoardStage timeline={timeline} eyebrow={`0${sid.slice(1)} · CONFOUND CONTROL`}>
        <CameraCut enterU={sub(u, 0, 0.16, easeEO)} exitU={exitU} direction="left" distance={20}>
          <SafeFrame paddingTop={72} paddingBottom={146}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={1140} height={280} viewBox="0 0 1140 280" style={{ overflow: 'visible' }}>
                <SplitPair
                  progress={p}
                  distance={24}
                  left={
                    <g transform="translate(120, 120)">
                      <text x={0} y={0} fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                        {sid === 'S05' ? '思考耗时未减' : '纯鼠标 vs 纯触控板'}
                      </text>
                      <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                        {sid === 'S05' ? '年长者同样认真动脑' : '组内分层趋势一致'}
                      </text>
                    </g>
                  }
                  right={
                    <g transform="translate(660, 120)">
                      <text x={0} y={0} fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={30} fontWeight={800}>
                        {sid === 'S05' ? '策略产出效率下降' : '横断面群体模式'}
                      </text>
                      <text x={0} y={44} fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={20}>
                        {sid === 'S05' ? '单位时间换来角度减少' : '不等于单人纵向变老轨迹'}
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

  const pEnd = sub(u, 0.2, 0.78, easeEO);
  return (
    <DarkBoardStage timeline={timeline} eyebrow="07 · FOUR-LAYER EVIDENCE CHAIN">
      <CameraCut enterU={sub(u, 0, 0.18, easeEO)} exitU={exitU} direction="up" distance={18}>
        <SafeFrame paddingTop={64} paddingBottom={146}>
          <div style={{ marginBottom: 24 }}>
            <SplitMaskText text="四层证据链：数据 → 统计 → 解释 → 因果" u={sub(u, 0, 0.35, easeEO)} fontSize={38} fontWeight={800} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <StepFlow
              progress={sub(u, 0.2, 0.85, easeEO)}
              steps={[
                { title: '1. 数据层', desc: '原始行为后效与总分', color: MATH_C.cyan },
                { title: '2. 统计层', desc: '控协变量与分层区间', color: MATH_C.amber },
                { title: '3. 解释层', desc: '代偿掩蔽认知假说', color: MATH_C.emerald },
                { title: '4. 因果层', desc: '留待纵向与脑调控', color: MATH_C.coral },
              ]}
            />
          </div>
          <div style={{ textAlign: 'center' }}>
            <RoughAnnotation type="underline" u={pEnd} color={MATH_C.coral} padding={5}>
              <span style={{ fontFamily: MATH_FONT.cn, fontSize: 22, color: MATH_C.coral, fontWeight: 700 }}>
                绝不把横断面模型相关说成实锤因果
              </span>
            </RoughAnnotation>
          </div>
        </SafeFrame>
      </CameraCut>
    </DarkBoardStage>
  );
};
