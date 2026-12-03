import React from 'react';
import { C, FONT_CN, FONT_MONO, LW } from '../../theme';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuad,
  lerp,
  px,
} from '../../lib/anim';
import { mix, rgba, shade, tint } from '../../lib/color';
import {
  BauhausStage,
  Callout45,
  cueWindow,
  sub,
  useElasticTimeline,
  type ElasticTimelineSpec,
} from '../../stage';
import { ImpactRipple } from '../../motion';
import {
  DuplicateSplit,
  MrnaStrand,
  NucleotideEnergy,
  Place,
  PolypeptideChain,
  RibosomeCutaway,
  SlashCleave,
  SnapInsert,
  TransferArc,
  TrnaMolecule,
  getRibosomeCutawayPorts,
} from '../../packs/bio';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;
const HAIRLINE = rgba(C.ink, 0.22);
const MUTED = rgba(C.ink, 0.62);

/**
 * 极简包豪斯几何蛋白因子徽标（IF1 / IF2 / IF3 / EF-Tu / EF-G / RF1 / RF2）
 */
const FactorBadge: React.FC<{
  label: string;
  subLabel?: string;
  color: string;
  width?: number;
  height?: number;
  highlight?: number;
  opacity?: number;
}> = ({
  label,
  subLabel,
  color,
  width = 86,
  height = 46,
  highlight = 0,
  opacity = 1,
}) => {
  const hw = width / 2;
  const hh = height / 2;
  const fillCol = highlight > 0.05 ? mix(color, C.yellow, highlight * 0.35) : tint(color, 0.14);
  return (
    <g opacity={px(clamp(opacity, 0, 1))}>
      {/* 包豪斯切角多边形而非圆角按钮 */}
      <polygon
        points={`${-hw + 8},${-hh} ${hw - 8},${-hh} ${hw},${-hh + 8} ${hw},${hh - 8} ${hw - 8},${hh} ${-hw + 8},${hh} ${-hw},${hh - 8} ${-hw},${-hh + 8}`}
        fill={fillCol}
        stroke={C.ink}
        strokeWidth={highlight > 0.2 ? LW.heavy : LW.line}
        strokeLinejoin="round"
      />
      <line
        x1={-hw + 12}
        y1={-hh + 5}
        x2={hw - 12}
        y2={-hh + 5}
        stroke={tint(color, 0.62)}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <text
        x={0}
        y={subLabel ? -2 : 6}
        textAnchor="middle"
        fontFamily={FONT_MONO}
        fontSize={16}
        fontWeight={800}
        fill={C.paper}
      >
        {label}
      </text>
      {subLabel && (
        <text
          x={0}
          y={14}
          textAnchor="middle"
          fontFamily={FONT_MONO}
          fontSize={11}
          fontWeight={700}
          fill={tint(color, 0.8)}
        >
          {subLabel}
        </text>
      )}
    </g>
  );
};

/**
 * 顶部极简四拍子延伸循环指示器（S05–S08 共用）
 */
const ElongationCycleStrip: React.FC<{
  activeStep: 1 | 2 | 3 | 4;
  progress: number;
}> = ({ activeStep, progress }) => {
  const steps = [
    { idx: 1, title: '1 进位', sub: 'EF-Tu·GTP', col: C.purple },
    { idx: 2, title: '2 成键', sub: '肽酰转移酶', col: C.red },
    { idx: 3, title: '3 转位', sub: 'EF-G·5\'→3\'', col: C.blue },
    { idx: 4, title: '4 释放', sub: 'E 位退出', col: C.teal },
  ] as const;

  return (
    <g transform="translate(520, 86)">
      <line x1={0} y1={28} x2={880} y2={28} stroke={HAIRLINE} strokeWidth={1.2} />
      {steps.map((st, i) => {
        const cx = 110 + i * 220;
        const isActive = st.idx === activeStep;
        const isPast = st.idx < activeStep;
        const op = isActive ? lerp(0.55, 1, progress) : isPast ? 0.62 : 0.3;
        return (
          <g key={st.idx} transform={`translate(${cx}, 28)`} opacity={px(op)}>
            <circle
              cx={0}
              cy={0}
              r={isActive ? 10 : 6}
              fill={isActive ? st.col : isPast ? C.ink : C.paper}
              stroke={isActive ? C.ink : MUTED}
              strokeWidth={isActive ? 2.4 : 1.5}
            />
            <text
              x={0}
              y={-18}
              textAnchor="middle"
              fontFamily={FONT_CN}
              fontSize={isActive ? 20 : 16}
              fontWeight={800}
              fill={isActive ? st.col : C.ink}
            >
              {st.title}
            </text>
            <text
              x={0}
              y={26}
              textAnchor="middle"
              fontFamily={FONT_MONO}
              fontSize={13}
              fontWeight={700}
              fill={isActive ? C.ink : MUTED}
            >
              {st.sub}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/**
 * 极简多肽链珠串（用于在核糖体出口或位点间精准可控生长）
 */
const PeptideBeads: React.FC<{
  x: number;
  y: number;
  count: number;
  stepY?: number;
  opacity?: number;
  highlightTip?: boolean;
}> = ({ x, y, count, stepY = -20, opacity = 1, highlightTip = false }) => {
  const palette = [C.yellow, C.blue, C.purple, C.teal, C.red, C.blue];
  return (
    <g opacity={px(opacity)}>
      {Array.from({ length: count }).map((_, i) => {
        const bx = x + Math.sin(i * 1.1) * 7;
        const by = y + i * stepY;
        const nextBx = x + Math.sin((i + 1) * 1.1) * 7;
        const nextBy = y + (i + 1) * stepY;
        return (
          <g key={i}>
            {i < count - 1 && (
              <line
                x1={px(bx)}
                y1={px(by)}
                x2={px(nextBx)}
                y2={px(nextBy)}
                stroke={C.ink}
                strokeWidth={3}
              />
            )}
            <circle
              cx={px(bx)}
              cy={px(by)}
              r={i === 0 && highlightTip ? 10.5 : 8.5}
              fill={i === 0 && highlightTip ? C.red : palette[i % palette.length]}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Ch10-E02：核糖体如何沿着 mRNA 一步步拼出多肽链？
 * 舒缓节奏定制：cueWindow span ∈ [0.58, 0.80]，easeOutCubic / easeInOutCubic / easeOutQuad，slowIdle = idlePhase * 0.4
 */
export const Episode: React.FC = () => {
  const { shot, u, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;
  const slowIdle = idlePhase * 0.4;

  // ==================== S01: 开篇 mRNA 线性轨道 + 5'→3' 方向 + 新生多肽链 ====================
  if (sid === 'S01') {
    const enterU = sub(u, 0, 0.34, easeOutCubic);
    const mrnaU = cueWindow(shot, u, 'mrna', 0.62, easeOutCubic, 0.3);
    const dirU = cueWindow(shot, u, 'dir', 0.66, easeInOutCubic, 0.42);
    const chainU = cueWindow(shot, u, 'chain', 0.62, easeOutCubic, 0.92);

    const riboX = lerp(740, 1080, dirU);
    const riboY = 540;
    const mrnaY = 602;

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 开篇极简包豪斯无框主标题 */}
          <g transform="translate(180, 128)" opacity={px(sub(u, 0, 0.32, easeOutCubic))}>
            <rect x={0} y={0} width={4} height={96} fill={C.blue} />
            <text
              x={24}
              y={42}
              fontFamily={FONT_CN}
              fontSize={44}
              fontWeight={800}
              fill={C.ink}
            >
              核糖体如何沿着 mRNA 拼出多肽链？
            </text>
            <text
              x={24}
              y={82}
              fontFamily={FONT_MONO}
              fontSize={18}
              fontWeight={700}
              fill={MUTED}
            >
              TRANSLATION · INITIATION · ELONGATION · TERMINATION · POLYSOME
            </text>
          </g>

          {/* 横向贯穿 mRNA 线性主轴 */}
          <g opacity={px(lerp(0.55, 1, mrnaU))}>
            <Place x={960} y={mrnaY} scale={1.16}>
              <MrnaStrand
                state={mrnaU > 0.25 ? 'highlighted' : 'idle'}
                progress={mrnaU}
                codons={['SD', 'AUG', 'UUU', 'GCA', 'CUG', 'UGA']}
                showDirection={true}
                showCodonGrid={true}
              />
            </Place>
          </g>

          {/* 5'→3' 方向标尺箭头 */}
          <g transform="translate(960, 724)" opacity={px(dirU)}>
            <line
              x1={-460}
              y1={0}
              x2={px(lerp(-460, 460, dirU))}
              y2={0}
              stroke={C.teal}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <polygon
              points={`${px(lerp(-460, 460, dirU))},0 ${px(lerp(-460, 460, dirU) - 16)},-9 ${px(lerp(-460, 460, dirU) - 16)},9`}
              fill={C.teal}
            />
            <text
              x={-486}
              y={6}
              textAnchor="end"
              fontFamily={FONT_MONO}
              fontSize={22}
              fontWeight={800}
              fill={C.blue}
            >
              5&apos;
            </text>
            <text
              x={486}
              y={6}
              textAnchor="start"
              fontFamily={FONT_MONO}
              fontSize={22}
              fontWeight={800}
              fill={C.blue}
            >
              3&apos;
            </text>
            <text
              x={0}
              y={34}
              textAnchor="middle"
              fontFamily={FONT_CN}
              fontSize={20}
              fontWeight={800}
              fill={C.teal}
            >
              翻译推进方向：5&apos; → 3&apos;
            </text>
          </g>

          {/* 沿轨道滑行的 70S 核糖体 + 逐渐伸出的多肽链 */}
          <g transform={`translate(${px(riboX)}, ${riboY})`}>
            <g transform="translate(24, -220)" opacity={px(lerp(0.35, 1, chainU))}>
              <Place x={0} y={0} scale={0.7}>
                <PolypeptideChain
                  state="growing"
                  progress={lerp(0.35, 1, chainU)}
                  length={6}
                  hasFMet={true}
                  orientation="vertical"
                />
              </Place>
            </g>
            <RibosomeCutaway
              width={440}
              height={370}
              variant="70S"
              viewMode="cutaway"
              state="ratcheting"
              progress={dirU}
              idlePhase={slowIdle}
              showLabels={true}
            />
          </g>

          <Callout45
            ax={riboX + 52}
            ay={riboY - 240}
            side="right"
            rise={40}
            run={86}
            label="新生多肽链"
            color={C.red}
            progress={chainU}
          />
        </g>
      </BauhausStage>
    );
  }

  // ==================== S02–S04: 肽链起始三步（30S+IF3/IF1+SD → IF2·GTP+fMet-tRNA入P位 → 50S扣合+GTP水解） ====================
  if (sid === 'S02' || sid === 'S03' || sid === 'S04') {
    const riboCx = 960;
    const riboCy = 492;
    const riboW = 580;
    const riboH = 488;

    const ssuU = sid === 'S02' ? cueWindow(shot, u, 'ssu', 0.62, easeOutCubic, 0.28) : 1;
    const if31U = sid === 'S02' ? cueWindow(shot, u, 'if31', 0.62, easeOutCubic, 0.47) : 1;
    const sdU = sid === 'S02' ? cueWindow(shot, u, 'sd', 0.64, easeOutCubic, 0.9) : 1;

    const gateU = sid === 'S03' ? cueWindow(shot, u, 'gate', 0.62, easeOutCubic, 0.08) : 0;
    const if2U = sid === 'S03' ? cueWindow(shot, u, 'if2', 0.64, easeOutCubic, 0.3) : sid === 'S04' ? 1 : 0;
    const fmetU = sid === 'S03' ? cueWindow(shot, u, 'fmet', 0.66, easeInOutCubic, 0.54) : sid === 'S04' ? 1 : 0;
    const sitePU = sid === 'S03' ? cueWindow(shot, u, 'siteP', 0.62, easeOutCubic, 0.74) : sid === 'S04' ? 1 : 0;

    const rel3U = sid === 'S04' ? cueWindow(shot, u, 'rel3', 0.62, easeInOutCubic, 0.08) : 0;
    const lsuU = sid === 'S04' ? cueWindow(shot, u, 'lsu', 0.66, easeInOutCubic, 0.25) : 0;
    const gtpU = sid === 'S04' ? cueWindow(shot, u, 'gtp', 0.64, easeOutCubic, 0.5) : 0;
    const complexU = sid === 'S04' ? cueWindow(shot, u, 'complex', 0.62, easeOutCubic, 0.84) : 0;

    const dissocProg = sid === 'S04' ? clamp(1 - lsuU, 0, 1) : 1;
    const riboState = dissocProg > 0.04 ? 'dissociated' : 'assembled';

    const ports = getRibosomeCutawayPorts({
      width: riboW,
      height: riboH,
      variant: '70S',
      viewMode: 'cutaway',
      state: 'assembled',
      progress: 0,
      idlePhase: slowIdle,
    });

    const pX = riboCx + ports.siteP.x;
    const pY = riboCy + ports.siteP.y;
    const aX = riboCx + ports.siteA.x;
    const aY = riboCy + ports.siteA.y;
    const mrnaY = riboCy + (ports.mrnaEntry.y + ports.mrnaExit.y) * 0.5 + 10;

    return (
      <BauhausStage timeline={timeline}>
        <g>
          {/* 底部 mRNA 模板轨道（含 SD 序列与 AUG 起始密码子） */}
          <Place x={riboCx} y={mrnaY + 12} scale={0.92}>
            <MrnaStrand
              state={sdU > 0.25 && sid === 'S02' ? 'highlighted' : sitePU > 0.25 ? 'highlighted' : 'idle'}
              highlightedIndex={sid === 'S02' ? 0 : 1}
              progress={sid === 'S02' ? sdU : sitePU}
              codons={['SD', 'AUG', 'UUU', 'GCA', 'CUG']}
              showDirection={true}
              showCodonGrid={true}
            />
          </Place>

          {/* 70S 核糖体：S02/S03 显示小亚基底座 + 上方虚影 50S；S04 真正扣合为完整 70S */}
          {sid === 'S04' ? (
            <g transform={`translate(${riboCx}, ${riboCy})`}>
              <RibosomeCutaway
                width={riboW}
                height={riboH}
                variant="70S"
                viewMode="cutaway"
                state={riboState}
                progress={dissocProg}
                idlePhase={slowIdle}
                showLabels={true}
              />
            </g>
          ) : (
            <g>
              {/* S02–S03 居中 30S 小亚基底座（用裁剪展示 30S + 上方虚线 50S 防早合示意） */}
              <g transform={`translate(${riboCx}, ${riboCy})`} opacity={px(ssuU)}>
                <RibosomeCutaway
                  width={riboW}
                  height={riboH}
                  variant="70S"
                  viewMode="cutaway"
                  state="dissociated"
                  progress={1}
                  idlePhase={slowIdle}
                  showLabels={true}
                />
              </g>

              {/* S03 明确标出 IF3 挡住上方 50S 的红色防早合闸门线 */}
              {sid === 'S03' && (
                <g opacity={px(gateU)}>
                  <line
                    x1={riboCx - 230}
                    y1={riboCy - 36}
                    x2={riboCx + 230}
                    y2={riboCy - 36}
                    stroke={C.red}
                    strokeWidth={3.5}
                    strokeDasharray="10 7"
                  />
                  <Callout45
                    ax={riboCx - 160}
                    ay={riboCy - 36}
                    side="left"
                    rise={56}
                    run={96}
                    label="IF3 阻挡 50S 早合"
                    color={C.red}
                    progress={gateU}
                  />
                </g>
              )}
            </g>
          )}

          {/* S02: SD 序列与 16S rRNA 配对卡扣 */}
          {sid === 'S02' && (
            <g>
              <SnapInsert
                progress={sdU}
                from={[riboCx - 165, mrnaY - 52]}
                to={[riboCx - 165, mrnaY - 6]}
                easing="linear"
              >
                <g>
                  {[-16, 0, 16].map((dx) => (
                    <line
                      key={dx}
                      x1={dx}
                      y1={-12}
                      x2={dx}
                      y2={12}
                      stroke={C.purple}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                  ))}
                </g>
              </SnapInsert>
              <ImpactRipple
                progress={sdU}
                x={riboCx - 165}
                y={mrnaY}
                radius={64}
                color={C.purple}
                secondaryColor={C.teal}
              />
              <Callout45
                ax={riboCx - 165}
                ay={mrnaY + 24}
                side="left"
                up={false}
                rise={48}
                run={104}
                label="16S rRNA 识别 SD 序列"
                color={C.purple}
                progress={sdU}
              />
              <Callout45
                ax={riboCx + 150}
                ay={riboCy + 135}
                side="right"
                up={false}
                rise={42}
                run={88}
                label="30S 小亚基"
                color={C.teal}
                progress={ssuU}
              />
            </g>
          )}

          {/* 起始因子 IF3（左侧门栓，S04 率先撤离） */}
          <g
            transform={`translate(${px(lerp(riboCx - 175, riboCx - 420, rel3U))}, ${px(lerp(riboCy - 18, riboCy - 96, rel3U))})`}
            opacity={px(if31U * (1 - rel3U * 0.92))}
          >
            <FactorBadge
              label="IF3"
              subLabel="防早合"
              color={C.red}
              highlight={sid === 'S03' ? gateU : if31U}
            />
          </g>

          {/* 起始因子 IF1（A 位占位块，S04 随 GTP 水解离开） */}
          <g
            transform={`translate(${px(lerp(aX, aX + 260, gtpU))}, ${px(lerp(aY + 24, aY - 80, gtpU))})`}
            opacity={px(if31U * (1 - gtpU * 0.95))}
          >
            <FactorBadge
              label="IF1"
              subLabel="占 A 位"
              color={C.blue}
              width={78}
              height={42}
              highlight={sid === 'S02' ? if31U : 0}
            />
          </g>

          {/* S03–S04: IF2·GTP 招募 fMet-tRNA 直接进入 P 位点 */}
          {(sid === 'S03' || sid === 'S04') && (
            <g>
              {sid === 'S03' ? (
                <TransferArc
                  progress={fmetU}
                  from={[1360, 260]}
                  to={[pX, pY - 8]}
                  arcHeight={-82}
                  trailColor={C.teal}
                  showTrail={true}
                  showArrivalPing={true}
                >
                  <Place x={0} y={0} scale={0.28}>
                    <TrnaMolecule
                      state="aminoacyl"
                      progress={fmetU}
                      anticodon="UAC"
                      aminoAcidLabel="fMet"
                      aminoAcidColor={C.yellow}
                    />
                  </Place>
                </TransferArc>
              ) : (
                <Place x={pX} y={pY - 8} scale={0.28}>
                  <TrnaMolecule
                    state="aminoacyl"
                    progress={1}
                    anticodon="UAC"
                    aminoAcidLabel="fMet"
                    aminoAcidColor={C.yellow}
                  />
                </Place>
              )}

              {/* IF2 + GTP 能量分子 */}
              <g
                transform={`translate(${px(lerp(sid === 'S03' ? 1270 : pX + 115, pX + 340, gtpU))}, ${px(lerp(sid === 'S03' ? 320 : pY - 68, pY - 190, gtpU))})`}
                opacity={px(if2U * (1 - gtpU * 0.92))}
              >
                <FactorBadge label="IF2" subLabel="招募者" color={C.teal} highlight={if2U} />
                <Place x={74} y={0} scale={0.24}>
                  <NucleotideEnergy
                    kind="GTP"
                    state={gtpU > 0.2 ? 'hydrolyzing' : 'triphosphate'}
                    progress={gtpU}
                  />
                </Place>
              </g>

              {sid === 'S03' && (
                <g>
                  <ImpactRipple
                    progress={sitePU}
                    x={pX}
                    y={pY + 20}
                    radius={64}
                    color={C.yellow}
                    secondaryColor={C.teal}
                  />
                  <Callout45
                    ax={pX + 26}
                    ay={pY - 86}
                    side="right"
                    rise={46}
                    run={108}
                    label="fMet-tRNA 直入 P 位"
                    color={C.teal}
                    progress={sitePU}
                  />
                </g>
              )}

              {sid === 'S04' && (
                <g>
                  {/* 50S 扣合波纹 & GTP 水解波纹 */}
                  <ImpactRipple
                    progress={lsuU}
                    x={riboCx}
                    y={riboCy - 90}
                    radius={116}
                    color={C.blue}
                    secondaryColor={C.teal}
                  />
                  <ImpactRipple
                    progress={gtpU}
                    x={pX + 180}
                    y={pY - 88}
                    radius={66}
                    color={C.yellow}
                    secondaryColor={C.red}
                  />
                  <Callout45
                    ax={riboCx - 180}
                    ay={riboCy - 124}
                    side="left"
                    rise={44}
                    run={96}
                    label="50S 大亚基扣合"
                    color={C.blue}
                    progress={lsuU}
                  />
                  <Callout45
                    ax={pX + 185}
                    ay={pY - 88}
                    side="right"
                    rise={46}
                    run={96}
                    label="GTP 水解·因子解离"
                    color={C.yellow}
                    progress={gtpU}
                  />
                  <Callout45
                    ax={riboCx + 195}
                    ay={riboCy + 90}
                    side="right"
                    up={false}
                    rise={44}
                    run={96}
                    label="70S 起始复合物"
                    color={C.teal}
                    progress={complexU}
                  />
                </g>
              )}
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S05–S08: 延伸四步循环（持久 70S 半剖机械舞台） ====================
  if (sid === 'S05' || sid === 'S06' || sid === 'S07' || sid === 'S08') {
    const riboCx = 960;
    const riboCy = 528;
    const riboW = 590;
    const riboH = 496;

    const step1U = sid === 'S05' ? cueWindow(shot, u, 'step1', 0.62, easeOutCubic, 0.31) : 1;
    const eftuU = sid === 'S05' ? cueWindow(shot, u, 'eftu', 0.66, easeInOutCubic, 0.48) : 0;
    const s05SiteAU = sid === 'S05' ? cueWindow(shot, u, 'siteA', 0.62, easeOutCubic, 0.92) : 0;

    const step2U = sid === 'S06' ? cueWindow(shot, u, 'step2', 0.62, easeOutCubic, 0.1) : 1;
    const ptaseU = sid === 'S06' ? cueWindow(shot, u, 'ptase', 0.66, easeOutCubic, 0.3) : 0;
    const bondU = sid === 'S06' ? cueWindow(shot, u, 'bond', 0.66, easeInOutCubic, 0.92) : 0;

    const step3U = sid === 'S07' ? cueWindow(shot, u, 'step3', 0.62, easeOutCubic, 0.08) : 1;
    const efgU = sid === 'S07' ? cueWindow(shot, u, 'efg', 0.66, easeInOutCubic, 0.25) : 0;
    const move3U = sid === 'S07' ? cueWindow(shot, u, 'move3', 0.72, easeInOutCubic, 0.91) : 0;

    const step4U = sid === 'S08' ? cueWindow(shot, u, 'step4', 0.62, easeOutCubic, 0.08) : 1;
    const siteEU = sid === 'S08' ? cueWindow(shot, u, 'siteE', 0.68, easeInOutCubic, 0.44) : 0;
    const sitePU = sid === 'S08' ? cueWindow(shot, u, 'siteP', 0.62, easeOutCubic, 0.68) : 0;
    const siteAU = sid === 'S08' ? cueWindow(shot, u, 'siteA', 0.62, easeOutCubic, 0.85) : 0;

    const ports = getRibosomeCutawayPorts({
      width: riboW,
      height: riboH,
      variant: '70S',
      viewMode: 'cutaway',
      state: sid === 'S07' ? 'ratcheting' : 'assembled',
      progress: sid === 'S07' ? move3U : 0,
      idlePhase: slowIdle,
    });

    const aX = riboCx + ports.siteA.x;
    const aY = riboCy + ports.siteA.y;
    const pX = riboCx + ports.siteP.x;
    const pY = riboCy + ports.siteP.y;
    const eX = riboCx + ports.siteE.x;
    const eY = riboCy + ports.siteE.y;
    const mrnaY = riboCy + (ports.mrnaEntry.y + ports.mrnaExit.y) * 0.5 + 10;

    // S07 mRNA 相对左移 1 格（约 104px），S08 保持新位置
    const mrnaShiftX = sid === 'S07' ? lerp(0, -104, move3U) : sid === 'S08' ? -104 : 0;
    const activeStep: 1 | 2 | 3 | 4 =
      sid === 'S05' ? 1 : sid === 'S06' ? 2 : sid === 'S07' ? 3 : 4;
    const activeProg =
      sid === 'S05' ? step1U : sid === 'S06' ? step2U : sid === 'S07' ? step3U : step4U;

    return (
      <BauhausStage timeline={timeline}>
        <g>
          {/* 顶部极简四拍子延伸循环指示器 */}
          <ElongationCycleStrip activeStep={activeStep} progress={activeProg} />

          {/* 横向 mRNA 轨道（S07 沿 5'→3' 相对左移 3 个核苷酸） */}
          <Place x={riboCx + mrnaShiftX} y={mrnaY + 12} scale={0.94}>
            <MrnaStrand
              state={sid === 'S07' ? 'highlighted' : 'idle'}
              progress={sid === 'S07' ? move3U : 0.4}
              codons={['AUG', 'UUU', 'GCA', 'CUG', 'AAG', 'UGA']}
              showDirection={true}
              showCodonGrid={true}
            />
          </Place>

          {/* 居中持久 70S 半剖核糖体 */}
          <g transform={`translate(${riboCx}, ${riboCy})`}>
            <RibosomeCutaway
              width={riboW}
              height={riboH}
              variant="70S"
              viewMode="cutaway"
              state={sid === 'S07' ? 'ratcheting' : 'assembled'}
              progress={sid === 'S07' ? move3U : 0}
              idlePhase={slowIdle}
              showLabels={true}
            />
          </g>

          {/* ===== S05: 第一步进位（EF-Tu·GTP 送新氨酰-tRNA 入 A 位） ===== */}
          {sid === 'S05' && (
            <g>
              {/* P 位已有的肽酰-tRNA */}
              <Place x={pX} y={pY - 12} scale={0.27}>
                <TrnaMolecule
                  state="peptidyl"
                  progress={1}
                  anticodon="UAC"
                  peptideCount={3}
                  aminoAcidColor={C.yellow}
                />
              </Place>

              {/* A 位空腔虚线引导 */}
              <circle
                cx={aX}
                cy={aY}
                r={42}
                fill={rgba(C.purple, 0.12)}
                stroke={C.purple}
                strokeWidth={2.5}
                strokeDasharray="6 5"
                opacity={px(1 - s05SiteAU * 0.5)}
              />

              {/* EF-Tu·GTP 携带新氨酰-tRNA 平稳送入 A 位 */}
              <TransferArc
                progress={eftuU}
                from={[1430, 310]}
                to={[aX, aY - 10]}
                arcHeight={-72}
                trailColor={C.purple}
                showTrail={true}
                showArrivalPing={true}
              >
                <g>
                  <Place x={0} y={0} scale={0.27}>
                    <TrnaMolecule
                      state="aminoacyl"
                      progress={eftuU}
                      anticodon="AAA"
                      aminoAcidLabel="Phe"
                      aminoAcidColor={C.purple}
                    />
                  </Place>
                  <g
                    transform={`translate(${px(lerp(72, 138, s05SiteAU))}, ${px(lerp(-18, -88, s05SiteAU))})`}
                    opacity={px(1 - s05SiteAU * 0.85)}
                  >
                    <FactorBadge label="EF-Tu" subLabel="进位" color={C.purple} width={84} height={42} />
                    <Place x={72} y={0} scale={0.22}>
                      <NucleotideEnergy
                        kind="GTP"
                        state={s05SiteAU > 0.25 ? 'hydrolyzing' : 'triphosphate'}
                        progress={s05SiteAU}
                      />
                    </Place>
                  </g>
                </g>
              </TransferArc>

              <ImpactRipple
                progress={s05SiteAU}
                x={aX}
                y={aY}
                radius={64}
                color={C.purple}
                secondaryColor={C.yellow}
              />
              <Callout45
                ax={aX + 36}
                ay={aY - 46}
                side="right"
                rise={52}
                run={108}
                label="EF-Tu·GTP 送入 A 位"
                color={C.purple}
                progress={s05SiteAU}
              />
            </g>
          )}

          {/* ===== S06: 第二步成键（肽酰转移酶催化 P 位肽链移至 A 位形成新肽键） ===== */}
          {sid === 'S06' && (
            <g>
              {/* 23S rRNA 肽酰转移酶催化核心暖金光晕 */}
              <circle
                cx={(pX + aX) * 0.5}
                cy={pY - 76}
                r={px(lerp(28, 72, ptaseU))}
                fill={rgba(C.yellow, 0.26 * ptaseU)}
                stroke={C.red}
                strokeWidth={3}
                strokeDasharray="7 5"
                opacity={px(ptaseU)}
              />

              {/* P 位 tRNA（成键后变脱氨酰） */}
              <Place x={pX} y={pY - 12} scale={0.27}>
                <TrnaMolecule
                  state={bondU > 0.55 ? 'deacylated' : 'aminoacyl'}
                  progress={bondU}
                  anticodon="UAC"
                  aminoAcidLabel=""
                  hidePeptideBeads={true}
                />
              </Place>

              {/* A 位氨酰-tRNA */}
              <Place x={aX} y={aY - 12} scale={0.27}>
                <TrnaMolecule
                  state="aminoacyl"
                  progress={1}
                  anticodon="AAA"
                  aminoAcidLabel="Phe"
                  aminoAcidColor={C.purple}
                />
              </Place>

              {/* 肽链珠串从 P 位顶部沿弧线转移到 A 位新氨基酸上方 */}
              <TransferArc
                progress={bondU}
                from={[pX, pY - 82]}
                to={[aX, aY - 94]}
                arcHeight={-66}
                trailColor={C.red}
                showTrail={true}
                showArrivalPing={true}
              >
                <PeptideBeads x={0} y={0} count={3} stepY={-20} highlightTip={bondU > 0.6} />
              </TransferArc>

              <ImpactRipple
                progress={bondU}
                x={aX}
                y={aY - 76}
                radius={68}
                color={C.red}
                secondaryColor={C.yellow}
              />

              <Callout45
                ax={(pX + aX) * 0.5 - 32}
                ay={pY - 110}
                side="left"
                rise={54}
                run={116}
                label="肽酰转移酶催化"
                color={C.yellow}
                progress={ptaseU}
              />
              <Callout45
                ax={aX + 26}
                ay={aY - 84}
                side="right"
                rise={52}
                run={104}
                label="形成新肽键"
                color={C.red}
                progress={bondU}
              />
            </g>
          )}

          {/* ===== S07: 第三步转位（EF-G·GTP 驱动核糖体沿 5'→3' 移 3 个核苷酸） ===== */}
          {sid === 'S07' && (
            <g>
              {/* 原 P 位脱氨酰 tRNA 平滑移入 E 位 */}
              <Place
                x={lerp(pX, eX, move3U)}
                y={lerp(pY - 12, eY - 12, move3U)}
                scale={0.27}
              >
                <TrnaMolecule state="deacylated" progress={1} anticodon="UAC" />
              </Place>

              {/* 原 A 位肽酰-tRNA 平滑移入 P 位 */}
              <Place
                x={lerp(aX, pX, move3U)}
                y={lerp(aY - 12, pY - 12, move3U)}
                scale={0.27}
              >
                <TrnaMolecule
                  state="peptidyl"
                  progress={1}
                  anticodon="AAA"
                  peptideCount={4}
                  aminoAcidColor={C.purple}
                />
              </Place>

              {/* EF-G·GTP 贴靠核糖体右侧推动转位 */}
              <g
                transform={`translate(${px(lerp(aX + 190, aX + 86, efgU))}, ${px(lerp(aY - 86, aY + 12, efgU))})`}
                opacity={px(efgU)}
              >
                <FactorBadge label="EF-G" subLabel="转位推动" color={C.blue} width={92} height={46} highlight={efgU} />
                <Place x={80} y={0} scale={0.24}>
                  <NucleotideEnergy
                    kind="GTP"
                    state={move3U > 0.35 ? 'hydrolyzing' : 'triphosphate'}
                    progress={move3U}
                  />
                </Place>
              </g>

              {/* 底部 5'→3' 精确步进 3 nt 标尺 */}
              <g transform={`translate(${riboCx}, ${mrnaY + 114})`} opacity={px(move3U)}>
                <line x1={-130} y1={0} x2={130} y2={0} stroke={C.blue} strokeWidth={3.5} />
                <line x1={-130} y1={-10} x2={-130} y2={10} stroke={C.blue} strokeWidth={3} />
                <line x1={130} y1={-10} x2={130} y2={10} stroke={C.blue} strokeWidth={3} />
                <polygon points="130,0 112,-9 112,9" fill={C.blue} />
                <text
                  x={0}
                  y={-16}
                  textAnchor="middle"
                  fontFamily={FONT_MONO}
                  fontSize={22}
                  fontWeight={800}
                  fill={C.blue}
                >
                  5&apos; → 3&apos; · +3 nt (1 密码子)
                </text>
              </g>

              <Callout45
                ax={aX + 126}
                ay={aY - 22}
                side="right"
                rise={54}
                run={100}
                label="EF-G 水解 GTP"
                color={C.blue}
                progress={efgU}
              />
            </g>
          )}

          {/* ===== S08: 第四步释放（E 位空 tRNA 脱离，P 位稳居，A 位再度空出） ===== */}
          {sid === 'S08' && (
            <g>
              {/* E 位空 tRNA 平稳向上左飘离 */}
              <g opacity={px(1 - siteEU * 0.85)}>
                <Place
                  x={lerp(eX, eX - 148, siteEU)}
                  y={lerp(eY - 12, eY - 136, siteEU)}
                  scale={0.27}
                  rotate={lerp(0, -18, siteEU)}
                >
                  <TrnaMolecule state="deacylated" progress={siteEU} anticodon="UAC" />
                </Place>
              </g>

              {/* P 位新肽酰-tRNA 稳居 */}
              <Place x={pX} y={pY - 12} scale={0.27}>
                <TrnaMolecule
                  state="peptidyl"
                  progress={sitePU}
                  anticodon="AAA"
                  peptideCount={4}
                  aminoAcidColor={C.purple}
                />
              </Place>

              {/* A 位再度空出，虚线空腔高亮 */}
              <circle
                cx={aX}
                cy={aY}
                r={44}
                fill={rgba(C.purple, 0.16 * siteAU)}
                stroke={C.purple}
                strokeWidth={3}
                strokeDasharray="7 5"
                opacity={px(siteAU)}
              />

              <Callout45
                ax={eX - 42}
                ay={eY - 52}
                side="left"
                rise={54}
                run={96}
                label="E 位空 tRNA 释放"
                color={C.teal}
                progress={siteEU}
              />
              <Callout45
                ax={pX}
                ay={pY - 110}
                side="left"
                rise={44}
                run={100}
                label="P 位稳居延伸肽链"
                color={C.blue}
                progress={sitePU}
              />
              <Callout45
                ax={aX + 38}
                ay={aY - 26}
                side="right"
                rise={48}
                run={92}
                label="A 位空出待下一轮"
                color={C.purple}
                progress={siteAU}
              />
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S09: 无框三列对照（EF-Tu 进位 vs 23S rRNA 高能酯键成键 vs EF-G 转位） ====================
  if (sid === 'S09') {
    const enterU = sub(u, 0, 0.34, easeOutCubic);
    const eftuU = cueWindow(shot, u, 'eftu', 0.64, easeOutCubic, 0.14);
    const efgU = cueWindow(shot, u, 'efg', 0.64, easeOutCubic, 0.31);
    const esterU = cueWindow(shot, u, 'ester', 0.66, easeOutCubic, 0.92);

    const cols = [
      {
        x: 210,
        title: 'EF-Tu',
        role: '进位 · 送入 A 位点',
        energy: '消耗 1 分子 GTP',
        col: C.purple,
        p: eftuU,
        kind: 'gtp' as const,
      },
      {
        x: 740,
        title: 'EF-G',
        role: '转位 · 5\'→3\' 移 3 nt',
        energy: '消耗 1 分子 GTP',
        col: C.blue,
        p: efgU,
        kind: 'gtp' as const,
      },
      {
        x: 1270,
        title: '肽酰转移酶',
        role: '成键 · 23S rRNA 催化',
        energy: '氨酰-tRNA 高能酯键',
        col: C.red,
        p: esterU,
        kind: 'ester' as const,
      },
    ];

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 两条极细发丝垂直分隔线 */}
          <line x1={690} y1={164} x2={690} y2={826} stroke={HAIRLINE} strokeWidth={1.2} />
          <line x1={1220} y1={164} x2={1220} y2={826} stroke={HAIRLINE} strokeWidth={1.2} />

          {cols.map((c) => (
            <g
              key={c.title}
              transform={`translate(${c.x}, 188)`}
              opacity={px(lerp(0.28, 1, c.p))}
            >
              <rect x={0} y={0} width={3} height={68} fill={c.col} />
              <text x={22} y={32} fontFamily={FONT_MONO} fontSize={32} fontWeight={800} fill={c.col}>
                {c.title}
              </text>
              <text x={22} y={62} fontFamily={FONT_CN} fontSize={20} fontWeight={700} fill={C.ink}>
                {c.role}
              </text>

              {/* 中央几何主徽 */}
              <g transform="translate(215, 252)">
                <circle
                  cx={0}
                  cy={0}
                  r={102}
                  fill={rgba(c.col, 0.08)}
                  stroke={c.col}
                  strokeWidth={2}
                />
                {c.kind === 'gtp' ? (
                  <Place x={0} y={0} scale={0.56}>
                    <NucleotideEnergy
                      kind="GTP"
                      state="hydrolyzing"
                      progress={c.p}
                    />
                  </Place>
                ) : (
                  <g>
                    <circle cx={-34} cy={0} r={22} fill={C.yellow} stroke={C.ink} strokeWidth={LW.line} />
                    <circle cx={34} cy={0} r={22} fill={C.red} stroke={C.ink} strokeWidth={LW.line} />
                    <line x1={-12} y1={0} x2={12} y2={0} stroke={C.red} strokeWidth={6} strokeLinecap="round" />
                    <text x={0} y={54} textAnchor="middle" fontFamily={FONT_CN} fontSize={18} fontWeight={800} fill={C.red}>
                      无需额外 GTP
                    </text>
                  </g>
                )}
              </g>

              {/* 底部能耗条 */}
              <g transform="translate(0, 424)">
                <line x1={0} y1={0} x2={430} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                <text x={0} y={42} fontFamily={FONT_CN} fontSize={17} fontWeight={700} fill={MUTED}>
                  能量来源
                </text>
                <text x={0} y={78} fontFamily={FONT_CN} fontSize={26} fontWeight={800} fill={c.col}>
                  {c.energy}
                </text>
              </g>
            </g>
          ))}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S10–S11: 肽链终止（UAA/UAG/UGA + RF1/RF2 识别 → 水解切断肽链 + 解离 30S/50S） ====================
  if (sid === 'S10' || sid === 'S11') {
    const riboCx = 820;
    const riboCy = 500;
    const riboW = 560;
    const riboH = 472;

    const stopU = sid === 'S10' ? cueWindow(shot, u, 'stop', 0.64, easeOutCubic, 0.24) : 1;
    const rfU = sid === 'S10' ? cueWindow(shot, u, 'rf', 0.66, easeInOutCubic, 0.82) : 1;

    const rf1U = sid === 'S11' ? cueWindow(shot, u, 'rf1', 0.6, easeOutCubic, 0.08) : 0;
    const rf2U = sid === 'S11' ? cueWindow(shot, u, 'rf2', 0.6, easeOutCubic, 0.26) : 0;
    const cleaveU = sid === 'S11' ? cueWindow(shot, u, 'cleave', 0.66, easeInOutCubic, 0.58) : 0;
    const dissocU = sid === 'S11' ? cueWindow(shot, u, 'dissoc', 0.68, easeInOutCubic, 0.87) : 0;

    const ports = getRibosomeCutawayPorts({
      width: riboW,
      height: riboH,
      variant: '70S',
      viewMode: 'cutaway',
      state: dissocU > 0.05 ? 'dissociated' : 'assembled',
      progress: dissocU,
      idlePhase: slowIdle,
    });

    const aX = riboCx + ports.siteA.x;
    const aY = riboCy + ports.siteA.y;
    const pX = riboCx + ports.siteP.x;
    const pY = riboCy + ports.siteP.y;
    const mrnaY = riboCy + (ports.mrnaEntry.y + ports.mrnaExit.y) * 0.5 + 10;

    return (
      <BauhausStage timeline={timeline}>
        <g>
          {/* mRNA 轨道（红色终止密码子 UGA 位于 A 位点下方） */}
          <g opacity={px(1 - dissocU * 0.35)}>
            <Place x={riboCx} y={mrnaY + 14} scale={0.88}>
              <MrnaStrand
                state="highlighted"
                progress={stopU}
                codons={['GCA', 'CUG', 'AAG', 'UGA', '3\'']}
                highlightedIndex={3}
                showDirection={true}
                showCodonGrid={true}
              />
            </Place>
          </g>

          {/* 70S 核糖体（S11 末段平稳拆回 50S + 30S） */}
          <g transform={`translate(${riboCx}, ${riboCy})`}>
            <RibosomeCutaway
              width={riboW}
              height={riboH}
              variant="70S"
              viewMode="cutaway"
              state={dissocU > 0.05 ? 'dissociated' : 'assembled'}
              progress={dissocU}
              idlePhase={slowIdle}
              showLabels={true}
            />
          </g>

          {/* P 位点肽酰-tRNA + S11 水解斜切释放完整多肽链 */}
          <g opacity={px(1 - dissocU * 0.7)}>
            <Place x={pX} y={pY - 10} scale={0.26}>
              <TrnaMolecule
                state={cleaveU > 0.45 ? 'deacylated' : 'aminoacyl'}
                progress={cleaveU}
                anticodon="UUC"
                aminoAcidLabel=""
                hidePeptideBeads={true}
              />
            </Place>
          </g>

          {sid === 'S10' ? (
            <PeptideBeads x={pX} y={pY - 82} count={5} stepY={-20} />
          ) : (
            <SlashCleave
              progress={cleaveU}
              x={pX}
              y={pY - 76}
              angleDeg={-28}
              bladeLength={110}
              splitDistance={48}
              bladeColor={C.red}
              leftPart={
                <g transform={`translate(0, ${px(lerp(0, -110, cleaveU))})`}>
                  <PeptideBeads x={pX} y={pY - 92} count={5} stepY={-20} highlightTip={true} />
                </g>
              }
              rightPart={
                <circle cx={pX} cy={pY - 66} r={5} fill={C.teal} stroke={C.ink} strokeWidth={1.5} />
              }
            />
          )}

          {/* 释放因子 RF2 落入 A 位点识别终止密码子 */}
          <g
            transform={`translate(${px(lerp(sid === 'S10' ? aX + 180 : aX, aX + 90 * dissocU, sid === 'S10' ? rfU : dissocU))}, ${px(lerp(sid === 'S10' ? aY - 140 : aY - 8, aY - 110 * dissocU, sid === 'S10' ? rfU : dissocU))})`}
            opacity={px(rfU * (1 - dissocU * 0.88))}
          >
            <FactorBadge label="RF2" subLabel="释放因子" color={C.red} width={94} height={50} highlight={rfU} />
          </g>

          {/* 右侧无框发丝线：终止密码子与 RF1 / RF2 分工对照 */}
          <g transform="translate(1240, 226)">
            <rect x={0} y={0} width={3} height={52} fill={C.red} opacity={px(stopU)} />
            <text x={20} y={24} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.red} opacity={px(stopU)}>
              三种终止密码子
            </text>
            <text x={20} y={52} fontFamily={FONT_MONO} fontSize={24} fontWeight={800} fill={C.ink} opacity={px(stopU)}>
              UAA · UAG · UGA
            </text>

            {/* RF1 分工 */}
            <g transform="translate(0, 118)" opacity={px(sid === 'S10' ? rfU * 0.7 : lerp(0.35, 1, rf1U))}>
              <line x1={0} y1={0} x2={470} y2={0} stroke={HAIRLINE} strokeWidth={1} />
              <rect x={0} y={14} width={3} height={58} fill={C.blue} />
              <text x={20} y={40} fontFamily={FONT_MONO} fontSize={26} fontWeight={800} fill={C.blue}>
                RF1
              </text>
              <text x={20} y={68} fontFamily={FONT_MONO} fontSize={20} fontWeight={700} fill={C.ink}>
                识别 UAA / UAG
              </text>
            </g>

            {/* RF2 分工 */}
            <g transform="translate(0, 232)" opacity={px(sid === 'S10' ? rfU * 0.7 : lerp(0.35, 1, rf2U))}>
              <line x1={0} y1={0} x2={470} y2={0} stroke={HAIRLINE} strokeWidth={1} />
              <rect x={0} y={14} width={3} height={58} fill={C.red} />
              <text x={20} y={40} fontFamily={FONT_MONO} fontSize={26} fontWeight={800} fill={C.red}>
                RF2
              </text>
              <text x={20} y={68} fontFamily={FONT_MONO} fontSize={20} fontWeight={700} fill={C.ink}>
                识别 UAA / UGA
              </text>
            </g>

            {/* S11 解离结果提示 */}
            {sid === 'S11' && (
              <g transform="translate(0, 356)" opacity={px(dissocU)}>
                <line x1={0} y1={0} x2={470} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                <text x={0} y={42} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.teal}>
                  肽链释放 · 拆回 30S + 50S
                </text>
              </g>
            )}
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S12: 镜头拉远——多核糖体串联同一条 mRNA 平行产出多条相同肽链 ====================
  if (sid === 'S12') {
    const singleU = cueWindow(shot, u, 'single', 0.62, easeOutCubic, 0.21);
    const polyU = cueWindow(shot, u, 'poly', 0.72, easeInOutCubic, 0.85);

    const mrnaY = 580;
    const riboPositions = [370, 665, 960, 1255, 1550];
    const chainCounts = [2, 3, 5, 6, 8];

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(sub(u, 0, 0.28, easeOutQuad))}>
          {/* 贯穿全画布的长链 mRNA 轨道 */}
          <line x1={180} y1={mrnaY} x2={1740} y2={mrnaY} stroke={C.ink} strokeWidth={LW.heavy + 2} strokeLinecap="round" />
          <line x1={180} y1={mrnaY} x2={1740} y2={mrnaY} stroke={C.yellow} strokeWidth={LW.mid + 1} strokeLinecap="round" />
          <text x={156} y={mrnaY + 7} textAnchor="end" fontFamily={FONT_MONO} fontSize={24} fontWeight={800} fill={C.blue}>
            5&apos;
          </text>
          <text x={1764} y={mrnaY + 7} textAnchor="start" fontFamily={FONT_MONO} fontSize={24} fontWeight={800} fill={C.blue}>
            3&apos;
          </text>

          {/* 左侧首台核糖体借 DuplicateSplit 引出串联队列 */}
          <DuplicateSplit
            progress={polyU}
            offset={[295, 0]}
            symmetric={false}
            origin={[370, mrnaY]}
            bridgeColor={C.teal}
            showBridge={true}
          >
            <g transform={`translate(370, ${mrnaY - 30})`} opacity={px(singleU)}>
              <PeptideBeads x={12} y={-110} count={2} stepY={-18} />
              <RibosomeCutaway
                width={230}
                height={194}
                variant="70S"
                viewMode="cutaway"
                state="ratcheting"
                progress={u}
                idlePhase={slowIdle}
              />
            </g>
          </DuplicateSplit>

          {/* 其余串联核糖体依次沿 5'→3' 渐次浮现，越近 3' 端肽链越长 */}
          {riboPositions.slice(2).map((rx, idx) => {
            const p = sub(polyU, idx * 0.22, Math.min(1, 0.48 + idx * 0.22), easeOutCubic);
            return (
              <g key={rx} transform={`translate(${rx}, ${mrnaY - 30})`} opacity={px(p)}>
                <PeptideBeads x={12} y={-110} count={chainCounts[idx + 2]} stepY={-18} highlightTip={idx === 2} />
                <RibosomeCutaway
                  width={230}
                  height={194}
                  variant="70S"
                  viewMode="cutaway"
                  state="ratcheting"
                  progress={u}
                  idlePhase={slowIdle + idx * 0.25}
                />
              </g>
            );
          })}

          {/* 底部极简说明标尺：同一条 mRNA，平行产出多条相同肽链 */}
          <g transform="translate(960, 720)" opacity={px(polyU)}>
            <line x1={-560} y1={0} x2={560} y2={0} stroke={HAIRLINE} strokeWidth={1.2} />
            <text x={0} y={44} textAnchor="middle" fontFamily={FONT_CN} fontSize={28} fontWeight={800} fill={C.teal}>
              多核糖体（Polysome）· 平行合成多条相同序列肽链
            </text>
            <text x={0} y={78} textAnchor="middle" fontFamily={FONT_CN} fontSize={19} fontWeight={700} fill={MUTED}>
              越靠近 3&apos; 端，已延伸出的多肽链越长
            </text>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S13: mRNA 长度定台数 + 原核边转录边翻译 vs 真核附着/游离双栏对照 ====================
  if (sid === 'S13') {
    const enterU = sub(u, 0, 0.3, easeOutCubic);
    const lenU = cueWindow(shot, u, 'len', 0.64, easeOutCubic, 0.25);
    const prokU = cueWindow(shot, u, 'prok', 0.66, easeOutCubic, 0.61);
    const eukU = cueWindow(shot, u, 'euk', 0.64, easeOutCubic, 0.81);

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 上方：mRNA 长度决定容纳核糖体台数标尺 */}
          <g transform="translate(220, 118)" opacity={px(lenU)}>
            <rect x={0} y={0} width={3} height={54} fill={C.yellow} />
            <text x={20} y={24} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.ink}>
              核糖体数量由 mRNA 长度决定
            </text>
            <text x={20} y={50} fontFamily={FONT_MONO} fontSize={16} fontWeight={700} fill={MUTED}>
              LONGER mRNA → MORE RIBOSOMES IN SERIES
            </text>
            {/* 极简长度对照双轨 */}
            <g transform="translate(680, 12)">
              <line x1={0} y1={10} x2={340} y2={10} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
              {[60, 170, 280].map((dx) => (
                <circle key={dx} cx={dx} cy={10} r={10} fill={C.teal} stroke={C.ink} strokeWidth={1.6} />
              ))}
              <line x1={0} y1={46} x2={720} y2={46} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
              {[60, 160, 260, 360, 460, 560, 660].map((dx) => (
                <circle key={dx} cx={dx} cy={46} r={10} fill={C.teal} stroke={C.ink} strokeWidth={1.6} />
              ))}
            </g>
          </g>

          <line x1={180} y1={226} x2={1740} y2={226} stroke={HAIRLINE} strokeWidth={1.2} />
          <line x1={960} y1={226} x2={960} y2={846} stroke={HAIRLINE} strokeWidth={1.2} />

          {/* 左栏：原核细胞——与 DNA 相连，边转录边翻译 */}
          <g transform="translate(220, 272)" opacity={px(lerp(0.3, 1, prokU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.teal} />
            <text x={20} y={28} fontFamily={FONT_CN} fontSize={28} fontWeight={800} fill={C.teal}>
              原核多核糖体
            </text>
            <text x={20} y={56} fontFamily={FONT_CN} fontSize={19} fontWeight={700} fill={MUTED}>
              与 DNA 结合 · 边转录边翻译（偶联）
            </text>

            {/* 几何化 DNA 主轴 + 垂挂的正在转录 mRNA 与串联核糖体 */}
            <g transform="translate(30, 166)">
              <line x1={0} y1={0} x2={610} y2={0} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
              <line x1={0} y1={12} x2={610} y2={12} stroke={shade(C.blue, 0.25)} strokeWidth={4} strokeLinecap="round" />
              <text x={0} y={-18} fontFamily={FONT_MONO} fontSize={18} fontWeight={800} fill={C.blue}>
                DNA 模板链
              </text>

              {/* 3 条从左到右逐渐变长的转录 mRNA，每条上串着核糖体 */}
              {[
                { x: 140, len: 120, n: 2 },
                { x: 310, len: 210, n: 4 },
                { x: 490, len: 300, n: 6 },
              ].map((branch) => (
                <g key={branch.x}>
                  <circle cx={branch.x} cy={6} r={12} fill={C.red} stroke={C.ink} strokeWidth={2} />
                  <line
                    x1={branch.x}
                    y1={18}
                    x2={branch.x}
                    y2={branch.len}
                    stroke={C.yellow}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  {Array.from({ length: branch.n }).map((_, k) => (
                    <circle
                      key={k}
                      cx={branch.x}
                      cy={56 + k * 42}
                      r={13}
                      fill={C.teal}
                      stroke={C.ink}
                      strokeWidth={1.8}
                    />
                  ))}
                </g>
              ))}
            </g>
          </g>

          {/* 右栏：真核细胞——附着内质网或游离于细胞质基质 */}
          <g transform="translate(1040, 272)" opacity={px(lerp(0.3, 1, eukU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.blue} />
            <text x={20} y={28} fontFamily={FONT_CN} fontSize={28} fontWeight={800} fill={C.blue}>
              真核多核糖体
            </text>
            <text x={20} y={56} fontFamily={FONT_CN} fontSize={19} fontWeight={700} fill={MUTED}>
              附着于内质网膜 · 或游离于胞质基质
            </text>

            {/* 上半区：附着内质网多核糖体 */}
            <g transform="translate(30, 152)">
              <text x={0} y={-14} fontFamily={FONT_CN} fontSize={20} fontWeight={800} fill={C.blue}>
                附着内质网膜
              </text>
              <path
                d="M 0 36 Q 160 12, 320 36 T 620 36"
                fill="none"
                stroke={C.blue}
                strokeWidth={14}
                strokeLinecap="round"
                opacity={0.28}
              />
              <path
                d="M 0 36 Q 160 12, 320 36 T 620 36"
                fill="none"
                stroke={C.yellow}
                strokeWidth={4}
              />
              {[90, 200, 310, 420, 530].map((cx) => (
                <circle key={cx} cx={cx} cy={28} r={14} fill={C.blue} stroke={C.ink} strokeWidth={2} />
              ))}
            </g>

            {/* 下半区：游离于胞质基质的多核糖体 */}
            <g transform="translate(30, 336)">
              <text x={0} y={-14} fontFamily={FONT_CN} fontSize={20} fontWeight={800} fill={C.purple}>
                游离于细胞质基质
              </text>
              <path
                d="M 20 42 C 160 88, 360 4, 600 54"
                fill="none"
                stroke={C.yellow}
                strokeWidth={4.5}
                strokeLinecap="round"
              />
              {[90, 210, 330, 450, 550].map((cx, i) => (
                <circle
                  key={cx}
                  cx={cx}
                  cy={i % 2 === 0 ? 48 : 34}
                  r={14}
                  fill={C.purple}
                  stroke={C.ink}
                  strokeWidth={2}
                />
              ))}
            </g>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S14: 片尾全景收束（左侧 70S 与多核糖体微缩 + 右侧三行极简金句） ====================
  const initU = cueWindow(shot, u, 'init', 0.64, easeOutCubic, 0.08);
  const elongU = cueWindow(shot, u, 'elong', 0.64, easeOutCubic, 0.21);
  const termU = cueWindow(shot, u, 'term', 0.66, easeOutCubic, 0.67);

  return (
    <BauhausStage timeline={timeline}>
      <g>
        {/* 左侧居中定格 70S 核糖体 + 底部 5'→3' 多核糖体缩影 */}
        <g transform="translate(560, 446)">
          <Place x={0} y={56} scale={0.78}>
            <MrnaStrand
              state="highlighted"
              progress={elongU}
              codons={['SD', 'AUG', 'UUU', 'GCA', 'UGA']}
              showDirection={true}
              showCodonGrid={false}
            />
          </Place>
          <RibosomeCutaway
            width={490}
            height={412}
            variant="70S"
            viewMode="cutaway"
            state="assembled"
            idlePhase={slowIdle}
            showLabels={true}
          />
          <PeptideBeads x={20} y={-188} count={5} stepY={-18} highlightTip={true} opacity={elongU} />
        </g>

        {/* 右侧极简三行收束金句（无框发丝线 + 3px 色条） */}
        <g transform="translate(1020, 246)">
          <rect x={0} y={0} width={3} height={410} fill={C.blue} opacity={px(initU)} />
          {[
            {
              k: '起始 · IF3 把关与 70S 装配',
              sub: '30S 认 SD 序列 · fMet-tRNA 直入 P 位 · 释放 IF3 扣 50S',
              col: C.teal,
              p: initU,
            },
            {
              k: '延伸 · 四步循环沿 5\'→3\' 移 3 nt',
              sub: 'EF-Tu 进位 · 肽酰转移酶成键 · EF-G 转位 · E 位释放',
              col: C.blue,
              p: elongU,
            },
            {
              k: '终止与并发 · RF 解离与多核糖体',
              sub: 'RF1/RF2 认 UAA/UAG/UGA · 多核糖体平行高产',
              col: C.red,
              p: termU,
            },
          ].map((row, idx) => (
            <g key={row.k} transform={`translate(28, ${idx * 144})`} opacity={px(row.p)}>
              <text x={0} y={36} fontFamily={FONT_CN} fontSize={32} fontWeight={800} fill={row.col}>
                {row.k}
              </text>
              <text x={0} y={72} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
                {row.sub}
              </text>
              {idx < 2 && (
                <line x1={0} y1={106} x2={690} y2={106} stroke={HAIRLINE} strokeWidth={1} />
              )}
            </g>
          ))}
        </g>
      </g>
    </BauhausStage>
  );
};
