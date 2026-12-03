import React from 'react';
import { easeOutCubic, lerp } from '../../lib/anim';
import { useElasticTimeline, cueWindow, sub, type ElasticTimelineSpec } from '../../stage';
import {
  CameraCut,
  CameraRig,
  NumberTicker,
  RoughAnnotation,
  SignalBeam,
  SplitMaskText,
  SplitPair,
  XRayPeel,
  easeEO,
} from '../../motion';
import { SafeFrame, CompareDual } from '../../layouts';
import {
  EditorialStage,
  PSYCH_C,
  PSYCH_FONT,
  EditorialBlock,
  ParadigmTimeline,
  BrainSchematic,
  GroupStatPlot,
} from '../../packs/psych';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

/**
 * Study Video Studio · Psychology & Cognitive Neuroscience Gold Demo (`Psych-Demo-E01`)
 * Nature Reviews / Vox 无框期刊美学 + Zero-Prose Visual Cinema 唯一示范锚点：
 * - 仅开篇（SplitMaskText）与收尾（<=3 短句）使用文字陈述
 * - 中段镜头（S02–S05）零笨重 StageHeader、零长段正文，纯靠图表、脉冲脑图与 2–6 字 Word-as-Object 动效叙事
 */
export const Episode: React.FC = () => {
  const { shot, u, exitU, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  // ==================== S01: 开篇临床分离（SplitMaskText 衬线论点 + 关键词对照 + 试次轴） ====================
  if (sid === 'S01') {
    const pWalk = cueWindow(shot, u, 'walk', 0.36, easeEO, 0.52);
    const pWalkCount = Math.max(sub(u, 0.2, 0.82, easeEO), pWalk);
    return (
      <EditorialStage timeline={timeline} issueLabel="CONSCIOUSNESS & VISION · BLINDSIGHT">
        <CameraCut enterU={sub(u, 0, 0.18)} exitU={exitU} direction="up" distance={24} blurPx={2.5}>
          <SafeFrame paddingTop={54} paddingBottom={152}>
            <div style={{ marginBottom: 24, flexShrink: 0 }}>
              <div
                style={{
                  fontFamily: PSYCH_FONT.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: '0.13em',
                  color: PSYCH_C.navy,
                  marginBottom: 10,
                }}
              >
                PATIENT TN · CLINICAL DISSOCIATION
              </div>
              <SplitMaskText
                text={'盲视（Blindsight）：\n眼前全黑，却能流畅绕过满走廊障碍'}
                u={sub(u, 0.0, 0.38)}
                fontFamily={PSYCH_FONT.serif}
                fontSize={44}
                fontWeight={800}
                lineHeight={1.2}
                color={PSYCH_C.ink}
              />
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                gap: 64,
                alignItems: 'center',
                paddingBottom: 10,
              }}
            >
              <EditorialBlock
                eyebrow="SUBJECTIVE"
                title="主观失明"
                accentColor={PSYCH_C.terracotta}
                metric={{
                  value: (
                    <RoughAnnotation type="underline" u={sub(u, 0.25, 0.55)} color={PSYCH_C.terracotta}>
                      <span>0%</span>
                    </RoughAnnotation>
                  ),
                  label: '自报可见',
                }}
                bullets={['双侧 V1 受损', '视野全黑']}
                progress={sub(u, 0.1, 0.45, easeOutCubic)}
                style={{ flex: 1 }}
              />

              <EditorialBlock
                eyebrow="BEHAVIOR"
                title="精准绕障"
                accentColor={PSYCH_C.sage}
                metric={{
                  value: <NumberTicker from={0} to={100} u={pWalkCount} suffix="%" fontSize={34} color={PSYCH_C.sage} />,
                  label: '无杖避让',
                }}
                bullets={['零碰撞穿行', '下意识侧身']}
                progress={sub(u, 0.14, 0.44, easeOutCubic)}
                style={{ flex: 1 }}
              />
            </div>

            <div style={{ flexShrink: 0 }}>
              <ParadigmTimeline
                title="临床与实验室测试范式"
                progress={sub(u, 0.12, 0.9, easeOutCubic)}
                steps={[
                  { title: '注视锚定', duration: '500 ms', caption: '注视中心', icon: 'fixation', accent: PSYCH_C.navy },
                  { title: '盲区刺激', duration: '300 ms', caption: '运动光点', icon: 'stimulus', accent: PSYCH_C.amber },
                  { title: '主观自报', duration: '口头', caption: '眼前全黑', icon: 'mask', accent: PSYCH_C.terracotta },
                  { title: '强迫绕障', duration: '行为', caption: '精准避让', icon: 'corridor', accent: PSYCH_C.sage },
                ]}
              />
            </div>
          </SafeFrame>
        </CameraCut>
      </EditorialStage>
    );
  }

  // ==================== S02: 实验室量化分离（零 StageHeader · 零正文 · Booktabs + NumberTicker + XRayPeel） ====================
  if (sid === 'S02') {
    const pBars = cueWindow(shot, u, 'bars', 0.4, easeEO, 0.45);
    const pPeel = sub(u, 0.5, 0.92, easeEO);
    return (
      <EditorialStage timeline={timeline} issueLabel="FORCED-CHOICE DISSOCIATION">
        <CameraCut enterU={sub(u, 0, 0.16)} exitU={exitU} direction="left" distance={34} blurPx={2.5}>
          <SafeFrame paddingTop={54} paddingBottom={152}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 48, alignItems: 'center' }}>
              <div style={{ flex: '0 0 62%', height: 640 }}>
                <GroupStatPlot
                  width={980}
                  height={640}
                  title="二选一强迫选择准确率 vs 主观可见度"
                  unit="%"
                  yMax={100}
                  chanceLine={{ value: 50, label: '50% 随机线' }}
                  significance={{ fromIndex: 0, toIndex: 1, label: '*** p < 0.001' }}
                  progress={lerp(0.22, 1, pBars)}
                  items={[
                    { label: '主观可见', sublabel: '口头报告', value: 4, error: 2, color: PSYCH_C.terracotta },
                    { label: '运动方向', sublabel: '光点左右', value: 85, error: 5, color: PSYCH_C.sage },
                    { label: '恐惧面孔', sublabel: '杏仁核预警', value: 81, error: 6, color: PSYCH_C.plum },
                  ]}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 42 }}>
                <div style={{ borderLeft: `2px solid ${PSYCH_C.sage}`, paddingLeft: 24 }}>
                  <div
                    style={{
                      fontFamily: PSYCH_FONT.mono,
                      fontSize: 12.5,
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      color: PSYCH_C.sage,
                      marginBottom: 10,
                    }}
                  >
                    FORCED-CHOICE ACCURACY
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
                    <RoughAnnotation type="circle" u={sub(u, 0.58, 0.94)} color={PSYCH_C.sage} padding={10}>
                      <NumberTicker from={50} to={85} u={pBars} suffix="%" fontSize={74} color={PSYCH_C.sage} />
                    </RoughAnnotation>
                    <span style={{ fontFamily: PSYCH_FONT.mono, fontSize: 16, fontWeight: 700, color: PSYCH_C.muted }}>
                      vs 50% 随机
                    </span>
                  </div>
                </div>

                {/* Word-as-Object XRayPeel：剥离「口头失明」表层，显露「后台感知」 */}
                <svg width={440} height={150} viewBox="0 0 440 150" style={{ display: 'block', overflow: 'visible' }}>
                  <XRayPeel
                    progress={pPeel}
                    x={0}
                    y={10}
                    width={430}
                    height={120}
                    scanColor={PSYCH_C.plum}
                    outer={
                      <g>
                        <line x1={0} y1={18} x2={410} y2={18} stroke={PSYCH_C.terracotta} strokeWidth={2} />
                        <text x={0} y={64} fill={PSYCH_C.terracotta} fontFamily={PSYCH_FONT.serif} fontSize={36} fontWeight={800}>
                          口头失明
                        </text>
                        <text x={0} y={102} fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.mono} fontSize={14} fontWeight={700}>
                          4% SUBJECTIVE REPORT
                        </text>
                      </g>
                    }
                    inner={
                      <g>
                        <line x1={0} y1={18} x2={410} y2={18} stroke={PSYCH_C.plum} strokeWidth={2} />
                        <text x={0} y={64} fill={PSYCH_C.plum} fontFamily={PSYCH_FONT.serif} fontSize={36} fontWeight={800}>
                          杏仁核静默预警
                        </text>
                        <text x={0} y={102} fill={PSYCH_C.sage} fontFamily={PSYCH_FONT.mono} fontSize={14} fontWeight={700}>
                          81% AFFECTIVE DETECTION
                        </text>
                      </g>
                    }
                  />
                </svg>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </EditorialStage>
    );
  }

  // ==================== S03: V1 主干道断裂（零 StageHeader · 零正文 · CameraRig 推入病灶） ====================
  if (sid === 'S03') {
    const pBreak = cueWindow(shot, u, 'break', 0.36, easeEO, 0.48);
    return (
      <EditorialStage timeline={timeline} issueLabel="PATHWAY 1 · V1 LESION">
        <CameraCut enterU={sub(u, 0, 0.16)} exitU={exitU} direction="left" distance={32} blurPx={2.5}>
          <SafeFrame paddingTop={54} paddingBottom={152}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 44, alignItems: 'center' }}>
              <div style={{ flex: '0 0 66%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontFamily: PSYCH_FONT.serif, fontSize: 19, fontWeight: 800, color: PSYCH_C.ink, paddingBottom: 8, borderBottom: `1px solid ${PSYCH_C.hairline}` }}>
                  ① 意识主干道在 V1 断裂
                </div>
                <div style={{ width: '100%', height: 560 }}>
                  <CameraRig u={pBreak} fromZoom={1} zoom={1.08} fromX={0.5} fromY={0.5} focusX={0.52} focusY={0.5}>
                    <BrainSchematic
                      width={1020}
                      height={560}
                      showLegend={false}
                      idlePhase={idlePhase}
                      lesions={['V1']}
                      highlight={{
                        Retina: { color: PSYCH_C.amber, label: '视网膜' },
                        LGN: { color: PSYCH_C.navy, label: 'LGN' },
                        V1: { color: PSYCH_C.terracotta, label: 'V1 病灶' },
                      }}
                      pathways={[
                        {
                          id: 'main-route',
                          nodes: ['Retina', 'LGN', 'V1'],
                          color: PSYCH_C.terracotta,
                          brokenAfterIndex: 1,
                          progress: lerp(0.18, 1.0, pBreak),
                        },
                      ]}
                    />
                  </CameraRig>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 8, borderTop: `1px solid ${PSYCH_C.hairline}`, fontFamily: PSYCH_FONT.cn, fontSize: 13.5, fontWeight: 700, color: PSYCH_C.ink }}>
                  <span style={{ display: 'inline-block', width: 24, height: 3, backgroundColor: PSYCH_C.terracotta }} />
                  <span>高清意识主干道（在 V1 处断裂）</span>
                </div>
              </div>

              {/* Word-as-Object 极简标签栈（零整段正文） */}
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 30, borderLeft: `2px solid ${PSYCH_C.terracotta}`, paddingLeft: 24 }}>
                <div>
                  <div style={{ fontFamily: PSYCH_FONT.mono, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.12em', color: PSYCH_C.terracotta }}>
                    CORTICAL ROUTE
                  </div>
                  <div style={{ fontFamily: PSYCH_FONT.mono, fontSize: 64, fontWeight: 800, color: PSYCH_C.terracotta, lineHeight: 1.05, marginTop: 6 }}>
                    ~90%
                  </div>
                  <div style={{ fontSize: 16, color: PSYCH_C.muted, marginTop: 4 }}>视神经主纤维</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: PSYCH_FONT.cn, fontSize: 24, fontWeight: 800, color: PSYCH_C.ink }}>
                  <div>视网膜 → LGN</div>
                  <div style={{ color: PSYCH_C.terracotta }}>✕ V1 损毁阻断</div>
                  <div>
                    <RoughAnnotation type="highlight" u={sub(u, 0.56, 0.9)} color="rgba(200, 90, 58, 0.24)">
                      <span>主观画面熄灭</span>
                    </RoughAnnotation>
                  </div>
                </div>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </EditorialStage>
    );
  }

  // ==================== S04: 皮层下旁路接管（零 StageHeader · 零正文 · 实时脉冲 + CameraRig 聚焦） ====================
  if (sid === 'S04') {
    const pBypass = cueWindow(shot, u, 'bypass', 0.4, easeEO, 0.34);
    const pAmyg = cueWindow(shot, u, 'amyg', 0.34, easeEO, 0.72);
    return (
      <EditorialStage timeline={timeline} issueLabel="PATHWAY 2 · SUBCORTICAL BYPASS">
        <CameraCut enterU={sub(u, 0, 0.16)} exitU={exitU} direction="left" distance={32} blurPx={2.5}>
          <SafeFrame paddingTop={54} paddingBottom={152}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 44, alignItems: 'center' }}>
              <div style={{ flex: '0 0 66%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontFamily: PSYCH_FONT.serif, fontSize: 19, fontWeight: 800, color: PSYCH_C.ink, paddingBottom: 8, borderBottom: `1px solid ${PSYCH_C.hairline}` }}>
                  ② 皮层下暗道实时脉冲传导
                </div>
                <div style={{ width: '100%', height: 560 }}>
                  <CameraRig u={pBypass} fromZoom={1.04} zoom={1.1} fromX={0.51} fromY={0.5} focusX={0.52} focusY={0.51}>
                    <BrainSchematic
                      width={1020}
                      height={560}
                      showLegend={false}
                      idlePhase={idlePhase}
                      lesions={['V1']}
                      highlight={{
                        Retina: { color: PSYCH_C.amber, label: '视网膜' },
                        LGN: { color: PSYCH_C.muted, label: 'LGN' },
                        V1: { color: PSYCH_C.terracotta, label: 'V1 病灶' },
                        SC: { color: PSYCH_C.sage, label: '上丘 SC' },
                        Pulvinar: { color: PSYCH_C.sage, label: '丘脑枕' },
                        MT: { color: PSYCH_C.navy, label: '运动视区 MT' },
                        Amygdala: { color: PSYCH_C.plum, label: '杏仁核' },
                      }}
                      pathways={[
                        {
                          id: 'main-broken',
                          nodes: ['Retina', 'LGN', 'V1'],
                          color: PSYCH_C.terracotta,
                          brokenAfterIndex: 1,
                          dashed: true,
                          progress: 1,
                        },
                        {
                          id: 'sub-motion',
                          nodes: ['Retina', 'SC', 'Pulvinar', 'MT'],
                          color: PSYCH_C.sage,
                          progress: lerp(0.15, 1.0, pBypass),
                        },
                        {
                          id: 'sub-emotion',
                          nodes: ['SC', 'Pulvinar', 'Amygdala'],
                          color: PSYCH_C.plum,
                          progress: pAmyg,
                        },
                      ]}
                    />
                  </CameraRig>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 36, paddingTop: 8, borderTop: `1px solid ${PSYCH_C.hairline}`, fontFamily: PSYCH_FONT.cn, fontSize: 13.5, fontWeight: 700, color: PSYCH_C.ink }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ display: 'inline-block', width: 22, borderTop: `3px dashed ${PSYCH_C.terracotta}` }} />
                    <span>主干道（断裂）</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ display: 'inline-block', width: 22, height: 3, backgroundColor: PSYCH_C.sage }} />
                    <span>运动避障旁路</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ display: 'inline-block', width: 22, height: 3, backgroundColor: PSYCH_C.plum }} />
                    <span>情绪预警旁路</span>
                  </span>
                </div>
              </div>

              {/* Word-as-Object 旁路脉络图（短关键词 + SignalBeam） */}
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 28 }}>
                <div style={{ borderLeft: `2px solid ${PSYCH_C.sage}`, paddingLeft: 22 }}>
                  <div style={{ fontFamily: PSYCH_FONT.mono, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.11em', color: PSYCH_C.sage }}>
                    SUBCORTICAL HUB
                  </div>
                  <div style={{ fontFamily: PSYCH_FONT.mono, fontSize: 56, fontWeight: 800, color: PSYCH_C.sage, lineHeight: 1.08, marginTop: 4 }}>
                    ~10%
                  </div>
                  <div style={{ fontSize: 16, color: PSYCH_C.muted }}>绕过 V1 直连纤维</div>
                </div>

                <svg width={400} height={240} viewBox="0 0 400 240" style={{ display: 'block', overflow: 'visible' }}>
                  <text x={0} y={118} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.cn} fontSize={22} fontWeight={800}>
                    上丘 → 丘脑枕
                  </text>
                  <SignalBeam d="M 152 108 Q 208 60 258 56" u={idlePhase} color={PSYCH_C.sage} strokeWidth={3} repeat />
                  <SignalBeam d="M 152 116 Q 208 168 258 176" u={(idlePhase + 0.35) % 1} color={PSYCH_C.plum} strokeWidth={3} repeat />

                  <g opacity={pBypass}>
                    <line x1={266} y1={34} x2={266} y2={76} stroke={PSYCH_C.sage} strokeWidth={2.5} />
                    <text x={280} y={54} fill={PSYCH_C.sage} fontFamily={PSYCH_FONT.cn} fontSize={21} fontWeight={800}>
                      运动视区
                    </text>
                    <text x={280} y={76} fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={14}>
                      导航避障
                    </text>
                  </g>

                  <g opacity={lerp(0.2, 1, pAmyg)}>
                    <line x1={266} y1={154} x2={266} y2={196} stroke={PSYCH_C.plum} strokeWidth={2.5} />
                    <text x={280} y={174} fill={PSYCH_C.plum} fontFamily={PSYCH_FONT.cn} fontSize={21} fontWeight={800}>
                      杏仁核
                    </text>
                    <text x={280} y={196} fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={14}>
                      情绪预警
                    </text>
                  </g>
                </svg>
              </div>
            </div>
          </SafeFrame>
        </CameraCut>
      </EditorialStage>
    );
  }

  // ==================== S05: 信息加工架构解耦（零 StageHeader · 零正文 · Word-as-Object SplitPair + XRayPeel） ====================
  if (sid === 'S05') {
    const pSplit = cueWindow(shot, u, 'split', 0.42, easeEO, 0.46);
    const pPeel = sub(u, 0.08, 0.5, easeEO);
    return (
      <EditorialStage timeline={timeline} issueLabel="COMPUTATION ≠ EXPERIENCE">
        <CameraCut enterU={sub(u, 0, 0.16)} exitU={exitU} direction="up" distance={28} blurPx={2.5}>
          <SafeFrame paddingTop={54} paddingBottom={152}>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={1520} height={620} viewBox="0 0 1520 620" style={{ display: 'block', width: '100%', height: '100%' }}>
                {/* 顶部单输入源 */}
                <text x={760} y={56} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.mono} fontSize={14} fontWeight={700} letterSpacing="0.14em">
                  VISUAL INPUT · DUAL DECOUPLING
                </text>
                <text x={760} y={102} textAnchor="middle" fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={36} fontWeight={800}>
                  同一份视觉输入
                </text>

                {/* 中段 XRayPeel：剥离主干表象，直视解耦内核 */}
                <XRayPeel
                  progress={pPeel}
                  x={440}
                  y={142}
                  width={640}
                  height={92}
                  scanColor={PSYCH_C.navy}
                  outer={
                    <g>
                      <text x={760} y={190} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={24} fontWeight={700}>
                        直觉误区：看见 = 意识到
                      </text>
                      <line x1={540} y1={216} x2={980} y2={216} stroke={PSYCH_C.border} strokeWidth={1.5} strokeDasharray="6 6" />
                    </g>
                  }
                  inner={
                    <g>
                      <text x={760} y={190} textAnchor="middle" fill={PSYCH_C.navy} fontFamily={PSYCH_FONT.cn} fontSize={26} fontWeight={800}>
                        硬件解耦：计算 ≠ 体验
                      </text>
                      <line x1={540} y1={216} x2={980} y2={216} stroke={PSYCH_C.navy} strokeWidth={2} />
                    </g>
                  }
                />

                {/* 中心 SplitPair 裂变：左侧「现象感质」vs 右侧「视觉计算」 */}
                <SplitPair
                  progress={pSplit}
                  distance={220}
                  axis="x"
                  left={
                    <g transform="translate(540, 320)">
                      <line x1={-160} y1={0} x2={160} y2={0} stroke={PSYCH_C.terracotta} strokeWidth={2.5} />
                      <text x={0} y={-24} textAnchor="middle" fill={PSYCH_C.terracotta} fontFamily={PSYCH_FONT.mono} fontSize={13} fontWeight={700}>
                        V1 CORTEX · OFFLINE
                      </text>
                      <text x={0} y={54} textAnchor="middle" fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={40} fontWeight={800}>
                        主观画面
                      </text>
                      <text x={0} y={108} textAnchor="middle" fill={PSYCH_C.terracotta} fontFamily={PSYCH_FONT.cn} fontSize={22} fontWeight={700}>
                        0% · 彻底熄灭
                      </text>
                      <text x={0} y={150} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={18}>
                        颜色 · 细节 · 觉知
                      </text>
                    </g>
                  }
                  right={
                    <g transform="translate(980, 320)">
                      <line x1={-160} y1={0} x2={160} y2={0} stroke={PSYCH_C.sage} strokeWidth={2.5} />
                      <text x={0} y={-24} textAnchor="middle" fill={PSYCH_C.sage} fontFamily={PSYCH_FONT.mono} fontSize={13} fontWeight={700}>
                        SC → PULVINAR · ACTIVE
                      </text>
                      <text x={0} y={54} textAnchor="middle" fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={40} fontWeight={800}>
                        后台计算
                      </text>
                      <text x={0} y={108} textAnchor="middle" fill={PSYCH_C.sage} fontFamily={PSYCH_FONT.cn} fontSize={22} fontWeight={700}>
                        85% · 独立运转
                      </text>
                      <text x={0} y={150} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={18}>
                        方位 · 绕障 · 预警
                      </text>
                    </g>
                  }
                />
              </svg>
            </div>
          </SafeFrame>
        </CameraCut>
      </EditorialStage>
    );
  }

  // ==================== S06: 收尾双概念界定（<=3 极简短句 + 无框 CompareDual） ====================
  const pComp = cueWindow(shot, u, 'compare', 0.36, easeEO, 0.48);
  return (
    <EditorialStage timeline={timeline} issueLabel="CONSCIOUSNESS FRAMEWORK">
      <CameraCut enterU={sub(u, 0, 0.16)} exitU={exitU} direction="left" distance={32} blurPx={2.5}>
        <CompareDual
          mode="editorial"
          eyebrow="NED BLOCK · DUAL BOUNDARY"
          title="意识科学的两条边界"
          accentColor={PSYCH_C.navy}
          leftTitle="通达意识（Access）"
          leftTag="简单问题"
          leftColor={PSYCH_C.navy}
          rightTitle="现象意识（Qualia）"
          rightTag="困难问题"
          rightColor={PSYCH_C.plum}
          left={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: sub(u, 0.06, 0.45, easeOutCubic) }}>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.navy}`, paddingLeft: 18, fontSize: 22, fontWeight: 700, color: PSYCH_C.ink }}>
                全脑工作空间广播
              </div>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.hairline}`, paddingLeft: 18, fontSize: 20, color: PSYCH_C.muted }}>
                支撑推理 · 决策 · 语言汇报
              </div>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.hairline}`, paddingLeft: 18, fontSize: 20, color: PSYCH_C.muted }}>
                典型参照：大语言模型功能通达
              </div>
            </div>
          }
          right={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: lerp(0.18, 1, pComp) }}>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.plum}`, paddingLeft: 18, fontSize: 22, fontWeight: 700, color: PSYCH_C.ink }}>
                <RoughAnnotation type="underline" u={sub(u, 0.52, 0.9)} color={PSYCH_C.plum}>
                  <span>纯粹第一人称内在体验</span>
                </RoughAnnotation>
              </div>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.hairline}`, paddingLeft: 18, fontSize: 20, color: PSYCH_C.muted }}>
                红之红 · 痛之痛（感质）
              </div>
              <div style={{ borderLeft: `2px solid ${PSYCH_C.hairline}`, paddingLeft: 18, fontSize: 20, color: PSYCH_C.muted }}>
                盲视证明：无感质仍可精准计算
              </div>
            </div>
          }
          bottomBanner={
            <div
              style={{
                borderTop: `1px solid ${PSYCH_C.hairline}`,
                borderLeft: `2.5px solid ${PSYCH_C.sage}`,
                padding: '10px 0 6px 18px',
                fontFamily: PSYCH_FONT.cn,
                fontSize: 18,
                fontWeight: 700,
                color: PSYCH_C.ink,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>结论：看见（计算）与「意识到看见」（感质）可物理分离。</span>
              <span style={{ fontFamily: PSYCH_FONT.mono, color: PSYCH_C.muted, fontSize: 13.5 }}>Psych-Demo-E01</span>
            </div>
          }
        />
      </CameraCut>
    </EditorialStage>
  );
};
