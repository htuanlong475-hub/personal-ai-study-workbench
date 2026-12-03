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
import { ImpactRipple, TransferArc, XRayPeel } from '../../motion';
import { PathwayMap } from '../../annot';
import {
  Place,
  RibosomeCutaway,
  TrnaMolecule,
  getRibosomeCutawayPorts,
} from '../../packs/bio';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;
const HAIRLINE = rgba(C.ink, 0.22);
const MUTED = rgba(C.ink, 0.62);

/**
 * 50S 大亚基外围 4 枚最近核糖体蛋白测距数据（严格按口播顺序：L3 -> L10e -> L4 -> L2）
 */
const PERIPHERAL_PROTEINS = [
  {
    id: 'l3',
    name: 'L3',
    dist: '18.4 Å',
    angleDeg: -146,
    radius: 238,
    color: C.purple,
  },
  {
    id: 'l10e',
    name: 'L10e',
    dist: '20.4 Å',
    angleDeg: -36,
    radius: 262,
    color: C.blue,
  },
  {
    id: 'l4',
    name: 'L4',
    dist: '21.8 Å',
    angleDeg: 34,
    radius: 280,
    color: C.teal,
  },
  {
    id: 'l2',
    name: 'L2',
    dist: '23.5 Å',
    angleDeg: 146,
    radius: 300,
    color: C.purple,
  },
] as const;

/**
 * 极简抽象 23S rRNA 折叠催化口袋（用于 S02 剥层内部、S03 中心锚点、S04 原子级特写）
 */
const Rrna23SPocket: React.FC<{
  scale?: number;
  highlightU: number;
  a2451U: number;
  idlePhase: number;
}> = ({ scale = 1, highlightU, a2451U, idlePhase }) => {
  const breathe = Math.sin(idlePhase * Math.PI * 2) * 3;
  return (
    <g transform={`scale(${px(scale, 3)})`}>
      {/* 23S rRNA 外围双环骨架 */}
      <path
        d={`M -112 -44 C -96 -112, 88 -116, 114 -42 C 136 22, 84 96, 0 ${px(86 + breathe)} C -84 96, -134 24, -112 -44 Z`}
        fill={rgba(C.red, lerp(0.05, 0.14, highlightU))}
        stroke={C.red}
        strokeWidth={px(lerp(3, 6.5, highlightU))}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={px(lerp(0.45, 1, highlightU))}
      />
      {/* 内折催化发夹臂 */}
      <path
        d="M -68 -18 C -46 -64, 48 -64, 68 -16 C 82 18, 38 52, 0 44 C -40 52, -84 18, -68 -18"
        fill="none"
        stroke={shade(C.red, 0.18)}
        strokeWidth={px(lerp(2.2, 4.5, highlightU))}
        strokeLinecap="round"
        opacity={px(lerp(0.35, 0.95, highlightU))}
      />
      {/* 核苷酸碱基短齿 */}
      {[-54, -28, 0, 28, 54].map((bx, i) => (
        <line
          key={i}
          x1={bx}
          y1={-52}
          x2={bx}
          y2={-36}
          stroke={C.red}
          strokeWidth={2.4}
          strokeLinecap="round"
          opacity={px(0.35 + 0.65 * highlightU)}
        />
      ))}
      {/* 核心残基 A2451（腺嘌呤五元+六元嘌呤双环简笔 + 暖金光晕） */}
      <g transform="translate(0, 4)">
        <circle
          cx={0}
          cy={0}
          r={px(lerp(14, 46, a2451U))}
          fill={rgba(C.yellow, 0.34 * a2451U)}
          stroke={C.yellow}
          strokeWidth={2.5}
          opacity={px(a2451U)}
        />
        <polygon
          points="-18,-8 -6,-18 10,-12 10,8 -6,16 -18,6"
          fill={mix(C.red, C.yellow, 0.55 * a2451U)}
          stroke={C.ink}
          strokeWidth={LW.line}
          strokeLinejoin="round"
          opacity={px(lerp(0.45, 1, a2451U))}
        />
        <polygon
          points="10,-12 24,-6 24,6 10,8"
          fill={mix(C.yellow, C.red, 0.35)}
          stroke={C.ink}
          strokeWidth={LW.thin}
          strokeLinejoin="round"
          opacity={px(lerp(0.45, 1, a2451U))}
        />
        <text
          x={0}
          y={44}
          textAnchor="middle"
          fontFamily={FONT_MONO}
          fontSize={18}
          fontWeight={800}
          fill={C.red}
          opacity={px(a2451U)}
        >
          A2451
        </text>
      </g>
    </g>
  );
};

/**
 * 极简 DNA 双螺旋图标（用于 S08 现代中心法则阶段）
 */
const MiniDnaHelix: React.FC<{ x: number; y: number; opacity: number; active: number }> = ({
  x,
  y,
  opacity,
  active,
}) => (
  <g transform={`translate(${x}, ${y})`} opacity={px(opacity)}>
    <path
      d="M -64 -20 C -36 -46, -12 22, 16 -4 C 42 -28, 56 20, 74 -8"
      fill="none"
      stroke={C.blue}
      strokeWidth={px(lerp(3.5, 5.5, active))}
      strokeLinecap="round"
    />
    <path
      d="M -64 12 C -36 38, -12 -30, 16 -4 C 42 20, 56 -28, 74 14"
      fill="none"
      stroke={C.teal}
      strokeWidth={px(lerp(3.5, 5.5, active))}
      strokeLinecap="round"
    />
    {[-46, -24, 0, 24, 48].map((rx, idx) => (
      <line
        key={idx}
        x1={rx}
        y1={idx % 2 === 0 ? -14 : -10}
        x2={rx}
        y2={idx % 2 === 0 ? 14 : 10}
        stroke={HAIRLINE}
        strokeWidth={2}
      />
    ))}
  </g>
);

/**
 * Ch10-E03：谁在真正催化肽键？核糖体的核酶本质与 RNA 世界
 * 舒缓节奏定制：cueWindow span ∈ [0.58, 0.78]，easeOutCubic / easeInOutCubic / easeOutQuad，slowIdle = idlePhase * 0.4
 */
export const Episode: React.FC = () => {
  const { shot, u, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;
  const slowIdle = idlePhase * 0.4;

  // ==================== S01: 悬念开篇（大标题 + 蛋白酶定势 vs 核糖体肽键催化核心） ====================
  if (sid === 'S01') {
    const titleU = sub(u, 0, 0.36, easeOutCubic);
    const proteinU = cueWindow(shot, u, 'protein', 0.64, easeOutCubic, 0.22);
    const riboU = cueWindow(shot, u, 'ribo', 0.66, easeOutCubic, 0.56);
    const bondU = cueWindow(shot, u, 'bond', 0.64, easeOutCubic, 0.8);

    const riboCx = 1310;
    const riboCy = 480;
    const riboW = 540;
    const riboH = 456;
    const ports = getRibosomeCutawayPorts({
      width: riboW,
      height: riboH,
      variant: '70S',
      viewMode: 'cutaway',
      state: 'assembled',
      idlePhase: slowIdle,
    });
    const ptcX = riboCx + (ports.siteP.x + ports.siteA.x) * 0.5;
    const ptcY = riboCy + (ports.siteP.y + ports.siteA.y) * 0.5 - 32;

    return (
      <BauhausStage timeline={timeline}>
        <g>
          {/* 左侧：极简包豪斯大标题 + 蛋白酶常识锚点 */}
          <g transform="translate(150, 240)">
            <rect
              x={0}
              y={0}
              width={4}
              height={px(lerp(0, 186, titleU))}
              fill={C.red}
            />
            <g
              transform={`translate(28, ${px(lerp(24, 0, titleU))})`}
              opacity={px(titleU)}
            >
              <text
                x={0}
                y={58}
                fontFamily={FONT_CN}
                fontSize={58}
                fontWeight={900}
                fill={C.ink}
              >
                谁在真正催化肽键？
              </text>
              <text
                x={0}
                y={118}
                fontFamily={FONT_CN}
                fontSize={28}
                fontWeight={700}
                fill={C.red}
              >
                核糖体的核酶本质与 RNA 世界
              </text>
              <text
                x={0}
                y={162}
                fontFamily={FONT_MONO}
                fontSize={16}
                fontWeight={700}
                fill={MUTED}
              >
                CH10 · E03 · RIBOZYME &amp; RNA WORLD
              </text>
            </g>

            {/* 常规认知锚点：绝大多数酶 = 蛋白质 */}
            <g transform="translate(28, 250)" opacity={px(proteinU)}>
              <line x1={0} y1={0} x2={520} y2={0} stroke={HAIRLINE} strokeWidth={1} />
              <g transform="translate(36, 62)">
                <circle
                  cx={0}
                  cy={0}
                  r={26}
                  fill={tint(C.purple, 0.25)}
                  stroke={C.ink}
                  strokeWidth={LW.line}
                />
                <path
                  d="M -10 -4 C -4 -14, 8 -12, 12 -2 C 14 8, -2 14, -10 6"
                  fill="none"
                  stroke={C.purple}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
              </g>
              <text
                x={84}
                y={56}
                fontFamily={FONT_CN}
                fontSize={24}
                fontWeight={800}
                fill={C.purple}
              >
                常规认知：绝大多数酶是蛋白质
              </text>
              <text
                x={84}
                y={86}
                fontFamily={FONT_CN}
                fontSize={18}
                fontWeight={600}
                fill={MUTED}
              >
                但在造蛋白的核心车间里……
              </text>
            </g>
          </g>

          {/* 右侧：半剖 70S 核糖体车间与中央待解肽键焦点 */}
          <g
            transform={`translate(${riboCx}, ${riboCy}) scale(${px(lerp(0.92, 1.0, riboU), 4)}) translate(${-riboCx}, ${-riboCy})`}
            opacity={px(lerp(0.35, 1, riboU))}
          >
            <g transform={`translate(${riboCx}, ${riboCy})`}>
              <RibosomeCutaway
                width={riboW}
                height={riboH}
                variant="70S"
                viewMode="cutaway"
                state="assembled"
                idlePhase={slowIdle}
                showLabels={true}
              />
            </g>
            <Place x={riboCx + ports.siteP.x} y={riboCy + ports.siteP.y - 10} scale={0.22}>
              <TrnaMolecule state="peptidyl" progress={riboU} peptideCount={3} aminoAcidColor={C.yellow} />
            </Place>
            <Place x={riboCx + ports.siteA.x} y={riboCy + ports.siteA.y - 10} scale={0.22}>
              <TrnaMolecule state="aminoacyl" progress={riboU} aminoAcidColor={C.blue} />
            </Place>

            {/* 催化肽键脉冲问号 */}
            <g opacity={px(bondU)}>
              <ImpactRipple
                progress={bondU}
                x={ptcX}
                y={ptcY}
                radius={78}
                color={C.red}
                secondaryColor={C.yellow}
              />
              <circle
                cx={ptcX}
                cy={ptcY}
                r={30}
                fill={C.red}
                stroke={C.ink}
                strokeWidth={LW.line}
              />
              <text
                x={ptcX}
                y={ptcY + 11}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={34}
                fontWeight={900}
                fill={C.paper}
              >
                ?
              </text>
              <Callout45
                ax={ptcX + 26}
                ay={ptcY - 22}
                side="right"
                rise={54}
                run={86}
                label="肽键催化核心"
                color={C.red}
                progress={bondU}
              />
            </g>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S02: 50S 大亚基 2.4 Å 晶体结构 X 光剥层 ====================
  if (sid === 'S02') {
    const lsuU = cueWindow(shot, u, 'lsu50', 0.72, easeInOutCubic, 0.24);
    const resU = cueWindow(shot, u, 'res24', 0.64, easeOutCubic, 0.44);
    const coreU = cueWindow(shot, u, 'core', 0.66, easeOutCubic, 0.72);

    const cx = 960;
    const cy = 472;
    const camScale = lerp(0.96, 1.06, sub(u, 0, 0.52, easeOutCubic));

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(${cx}, ${cy}) scale(${px(camScale, 4)}) translate(${-cx}, ${-cy})`}
        >
          {/* XRayPeel：传入已缓动的 lsuU，easing 固定为 linear */}
          <XRayPeel
            progress={lsuU}
            easing="linear"
            x={cx - 380}
            y={cy - 300}
            width={760}
            height={600}
            direction="right"
            scanColor={C.teal}
            outer={
              <g transform={`translate(${cx}, ${cy})`}>
                <RibosomeCutaway
                  width={620}
                  height={520}
                  variant="70S"
                  viewMode="iconic"
                  state="assembled"
                  idlePhase={slowIdle}
                />
              </g>
            }
            inner={
              <g transform={`translate(${cx}, ${cy})`}>
                {/* 晶体衍射极细同心参考网格 */}
                {[95, 165, 235].map((r) => (
                  <circle
                    key={r}
                    cx={0}
                    cy={-12}
                    r={r}
                    fill="none"
                    stroke={HAIRLINE}
                    strokeWidth={1.2}
                    strokeDasharray="6 6"
                  />
                ))}
                <line x1={-260} y1={-12} x2={260} y2={-12} stroke={HAIRLINE} strokeWidth={1} />
                <line x1={0} y1={-250} x2={0} y2={230} stroke={HAIRLINE} strokeWidth={1} />
                <g opacity={0.34}>
                  <RibosomeCutaway
                    width={620}
                    height={520}
                    variant="70S"
                    viewMode="cutaway"
                    state="assembled"
                    idlePhase={slowIdle}
                  />
                </g>
                <g transform="translate(0, -12)">
                  <Rrna23SPocket scale={1.15} highlightU={coreU} a2451U={coreU * 0.45} idlePhase={slowIdle} />
                </g>
              </g>
            }
          />

          {/* 左侧：50S 大亚基与 2.4 Å 高分辨率标尺 */}
          <g transform="translate(170, 210)" opacity={px(resU)}>
            <rect x={0} y={0} width={3} height={112} fill={C.blue} />
            <text x={20} y={32} fontFamily={FONT_MONO} fontSize={28} fontWeight={800} fill={C.blue}>
              50S 大亚基晶体结构
            </text>
            <text x={20} y={76} fontFamily={FONT_MONO} fontSize={44} fontWeight={900} fill={C.ink}>
              2.4 Å
            </text>
            <text x={20} y={104} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
              原子级分辨率 · 1 Å = 0.1 nm
            </text>
          </g>

          {/* 中央催化中心波纹与引线标注 */}
          {coreU > 0.04 && (
            <g>
              <ImpactRipple
                progress={coreU}
                x={cx}
                y={cy - 12}
                radius={110}
                color={C.red}
                secondaryColor={C.yellow}
              />
              <Callout45
                ax={cx + 52}
                ay={cy - 44}
                side="right"
                rise={64}
                run={116}
                label="肽酰转移催化中心"
                color={C.red}
                progress={coreU}
              />
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S03: 同心测距雷达（L3 / L10e / L4 / L2 依次点亮 + 18.4–23.5 Å 无蛋白禁区） ====================
  if (sid === 'S03') {
    const enterU = sub(u, 0, 0.28, easeOutQuad);
    const l3U = cueWindow(shot, u, 'l3', 0.6, easeOutCubic, 0.44);
    const l10eU = cueWindow(shot, u, 'l10e', 0.6, easeOutCubic, 0.52);
    const l4U = cueWindow(shot, u, 'l4', 0.6, easeOutCubic, 0.6);
    const l2U = cueWindow(shot, u, 'l2', 0.6, easeOutCubic, 0.66);
    const zoneU = cueWindow(shot, u, 'zone', 0.66, easeInOutCubic, 0.8);

    const cueMap: Record<string, number> = {
      l3: l3U,
      l10e: l10eU,
      l4: l4U,
      l2: l2U,
    };

    const cx = 960;
    const cy = 468;

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 同心测距基准环：18 Å 内为红色警示禁区 */}
          <circle
            cx={cx}
            cy={cy}
            r={216}
            fill={rgba(C.red, lerp(0.03, 0.11, zoneU))}
            stroke={C.red}
            strokeWidth={px(lerp(2, 3.5, zoneU))}
            strokeDasharray="10 7"
          />
          <circle
            cx={cx}
            cy={cy}
            r={296}
            fill="none"
            stroke={HAIRLINE}
            strokeWidth={1.5}
            strokeDasharray="6 6"
          />

          {/* 十字准星发丝线 */}
          <line x1={cx - 340} y1={cy} x2={cx + 340} y2={cy} stroke={HAIRLINE} strokeWidth={1} />
          <line x1={cx} y1={cy - 320} x2={cx} y2={cy + 320} stroke={HAIRLINE} strokeWidth={1} />

          {/* 中央活性中心锚点 */}
          <g transform={`translate(${cx}, ${cy})`}>
            <Rrna23SPocket scale={0.78} highlightU={0.75} a2451U={0.35} idlePhase={slowIdle} />
            <circle cx={0} cy={0} r={10} fill={C.red} stroke={C.ink} strokeWidth={2} />
          </g>

          {/* 严格按口播顺序点亮 4 枚外围核糖体蛋白及径向测距线 */}
          {PERIPHERAL_PROTEINS.map((p) => {
            const pU = cueMap[p.id] ?? 0;
            const rad = (p.angleDeg * Math.PI) / 180;
            const pxPos = cx + Math.cos(rad) * p.radius;
            const pyPos = cy + Math.sin(rad) * p.radius;
            const lineEndX = lerp(cx, pxPos, pU);
            const lineEndY = lerp(cy, pyPos, pU);
            const midX = (cx + pxPos) * 0.5;
            const midY = (cy + pyPos) * 0.5;
            const isLeft = Math.cos(rad) < 0;

            return (
              <g key={p.id}>
                {/* 径向距离测量线 */}
                {pU > 0.02 && (
                  <line
                    x1={cx}
                    y1={cy}
                    x2={px(lineEndX)}
                    y2={px(lineEndY)}
                    stroke={p.color}
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    opacity={px(0.85 * pU)}
                  />
                )}
                {/* 蛋白球形结构域 */}
                <g
                  transform={`translate(${px(pxPos)}, ${px(pyPos)}) scale(${px(lerp(0.76, 1.0, pU), 3)})`}
                  opacity={px(lerp(0.28, 1, pU))}
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={32}
                    fill={tint(p.color, 0.25)}
                    stroke={C.ink}
                    strokeWidth={LW.line}
                  />
                  <text
                    x={0}
                    y={7}
                    textAnchor="middle"
                    fontFamily={FONT_MONO}
                    fontSize={20}
                    fontWeight={900}
                    fill={C.ink}
                  >
                    {p.name}
                  </text>
                </g>
                {/* 距离数值标注 */}
                <g opacity={px(pU)}>
                  <text
                    x={px(midX + (isLeft ? -16 : 16))}
                    y={px(midY - 10)}
                    textAnchor={isLeft ? 'end' : 'start'}
                    fontFamily={FONT_MONO}
                    fontSize={22}
                    fontWeight={800}
                    fill={p.color}
                  >
                    {p.dist}
                  </text>
                </g>
              </g>
            );
          })}

          {/* 18.4–23.5 Å 无蛋白禁区定格标尺（右侧无框竖条） */}
          <g transform="translate(1395, 290)" opacity={px(zoneU)}>
            <rect x={0} y={0} width={3} height={156} fill={C.red} />
            <text x={20} y={36} fontFamily={FONT_MONO} fontSize={32} fontWeight={900} fill={C.red}>
              18.4–23.5 Å
            </text>
            <text x={20} y={76} fontFamily={FONT_CN} fontSize={26} fontWeight={800} fill={C.ink}>
              无蛋白禁区
            </text>
            <line x1={20} y1={96} x2={340} y2={96} stroke={HAIRLINE} strokeWidth={1} />
            <text x={20} y={130} fontFamily={FONT_CN} fontSize={18} fontWeight={600} fill={MUTED}>
              L3 / L10e / L4 / L2 全在界外
            </text>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S04: 推镜深入催化核心（无蛋白侧链 + 23S rRNA + A2451 催化肽键） ====================
  if (sid === 'S04') {
    const noproU = cueWindow(shot, u, 'nopro', 0.62, easeOutCubic, 0.24);
    const rrnaU = cueWindow(shot, u, 'rrna23', 0.68, easeInOutCubic, 0.64);
    const a2451U = cueWindow(shot, u, 'a2451', 0.68, easeOutCubic, 0.82);

    const cx = 960;
    const cy = 468;
    const camScale = lerp(0.95, 1.12, sub(u, 0, 0.55, easeInOutCubic));

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(${cx}, ${cy}) scale(${px(camScale, 4)}) translate(${-cx}, ${-cy})`}
        >
          {/* 外围蛋白随“没有蛋白质侧链”退至边缘并淡化 */}
          {PERIPHERAL_PROTEINS.map((p) => {
            const rad = (p.angleDeg * Math.PI) / 180;
            const dist = lerp(p.radius, p.radius + 95, noproU);
            const pxPos = cx + Math.cos(rad) * dist;
            const pyPos = cy + Math.sin(rad) * dist;
            return (
              <g
                key={p.id}
                transform={`translate(${px(pxPos)}, ${px(pyPos)})`}
                opacity={px(lerp(0.62, 0.14, noproU))}
              >
                <circle cx={0} cy={0} r={28} fill={tint(p.color, 0.3)} stroke={C.ink} strokeWidth={1.5} />
                <text x={0} y={6} textAnchor="middle" fontFamily={FONT_MONO} fontSize={16} fontWeight={800} fill={C.ink}>
                  {p.name}
                </text>
              </g>
            );
          })}

          {/* 禁区边界细环 */}
          <circle
            cx={cx}
            cy={cy}
            r={236}
            fill={rgba(C.yellow, 0.05 * rrnaU)}
            stroke={rgba(C.red, 0.35)}
            strokeWidth={2}
            strokeDasharray="8 6"
          />

          {/* 左右底物锚点：P 位肽酰链 与 A 位新氨基酸 */}
          <g opacity={px(lerp(0.4, 1, rrnaU))}>
            <g transform={`translate(${cx - 148}, ${cy - 72})`}>
              <circle cx={-34} cy={0} r={14} fill={C.blue} stroke={C.ink} strokeWidth={LW.thin} />
              <circle cx={0} cy={0} r={16} fill={C.blue} stroke={C.ink} strokeWidth={LW.line} />
              <text x={-16} y={-28} textAnchor="middle" fontFamily={FONT_CN} fontSize={18} fontWeight={800} fill={C.blue}>
                P 位肽链
              </text>
            </g>
            <g transform={`translate(${cx + 148}, ${cy - 72})`}>
              <circle cx={0} cy={0} r={16} fill={C.teal} stroke={C.ink} strokeWidth={LW.line} />
              <text x={0} y={-28} textAnchor="middle" fontFamily={FONT_CN} fontSize={18} fontWeight={800} fill={C.teal}>
                A 位新氨基酸
              </text>
            </g>
          </g>

          {/* 居中放大 23S rRNA 催化口袋 + A2451 残基 */}
          <g transform={`translate(${cx}, ${cy + 26})`}>
            <Rrna23SPocket scale={1.48} highlightU={rrnaU} a2451U={a2451U} idlePhase={slowIdle} />
          </g>

          {/* A2451 催化质子穿梭并形成新肽键的抛物线能量弧 */}
          {a2451U > 0.04 && (
            <g>
              <TransferArc
                progress={a2451U}
                from={[cx - 130, cy - 72]}
                to={[cx + 130, cy - 72]}
                arcHeight={-66}
                trailColor={C.yellow}
                showTrail={true}
                showArrivalPing={true}
              >
                <circle cx={0} cy={0} r={8} fill={C.yellow} stroke={C.ink} strokeWidth={2} />
              </TransferArc>
              <ImpactRipple
                progress={a2451U}
                x={cx}
                y={cy + 32}
                radius={96}
                color={C.yellow}
                secondaryColor={C.red}
              />
            </g>
          )}

          {/* 严格按口播依次弹出的极细引线标注 */}
          <Callout45
            ax={cx - 188}
            ay={cy + 122}
            side="left"
            up={false}
            rise={40}
            run={92}
            label="无蛋白侧链参与"
            color={MUTED}
            progress={noproU}
          />
          <Callout45
            ax={cx + 154}
            ay={cy + 62}
            side="right"
            up={false}
            rise={46}
            run={96}
            label="23S rRNA 骨架"
            color={C.red}
            progress={rrnaU}
          />
          <Callout45
            ax={cx + 42}
            ay={cy + 16}
            side="right"
            rise={108}
            run={136}
            label="A2451 催化肽键"
            color={C.yellow}
            progress={a2451U}
          />
        </g>
      </BauhausStage>
    );
  }

  // ==================== S05: 左右无框对照（r 蛋白折叠维稳 vs 23S rRNA 核酶定性） ====================
  if (sid === 'S05') {
    const enterU = sub(u, 0, 0.34, easeOutCubic);
    const foldU = cueWindow(shot, u, 'fold', 0.64, easeOutCubic, 0.28);
    const coreU = cueWindow(shot, u, 'core', 0.64, easeOutCubic, 0.56);
    const ribozymeU = cueWindow(shot, u, 'ribozyme', 0.66, easeOutCubic, 0.84);

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 中央极细发丝分隔线 */}
          <line x1={960} y1={140} x2={960} y2={840} stroke={HAIRLINE} strokeWidth={1.2} />

          {/* 左栏：核糖体蛋白（辅助折叠维稳，不触碰核心） */}
          <g transform="translate(200, 180)" opacity={px(lerp(0.32, 1, foldU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.purple} />
            <text x={20} y={28} fontFamily={FONT_CN} fontSize={28} fontWeight={800} fill={C.purple}>
              核糖体蛋白
            </text>
            <text x={20} y={56} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
              外围辅助折叠与构象维稳
            </text>

            <g transform="translate(320, 260)">
              {/* 虚线边界环 */}
              <circle
                cx={0}
                cy={0}
                r={126}
                fill={rgba(C.purple, 0.05)}
                stroke={C.purple}
                strokeWidth={2}
                strokeDasharray="6 6"
              />
              {/* 6 枚外围蛋白向内托举 */}
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const gx = Math.cos(rad) * 114;
                const gy = Math.sin(rad) * 114;
                const tx = Math.cos(rad) * 62;
                const ty = Math.sin(rad) * 62;
                return (
                  <g key={deg}>
                    <line
                      x1={px(gx)}
                      y1={px(gy)}
                      x2={px(tx)}
                      y2={px(ty)}
                      stroke={C.purple}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={px(gx)}
                      cy={px(gy)}
                      r={19}
                      fill={tint(C.purple, 0.25)}
                      stroke={C.ink}
                      strokeWidth={LW.line}
                    />
                  </g>
                );
              })}
              <text
                x={0}
                y={8}
                textAnchor="middle"
                fontFamily={FONT_CN}
                fontSize={20}
                fontWeight={800}
                fill={MUTED}
              >
                不接触核心
              </text>
            </g>

            <g transform="translate(0, 446)">
              <line x1={0} y1={0} x2={640} y2={0} stroke={HAIRLINE} strokeWidth={1} />
              <text x={16} y={40} fontFamily={FONT_CN} fontSize={22} fontWeight={800} fill={C.ink}>
                维持 rRNA 精确三维折叠构象
              </text>
            </g>
          </g>

          {/* 右栏：23S rRNA 催化核心 → 核酶定性 */}
          <g transform="translate(1060, 180)" opacity={px(lerp(0.28, 1, coreU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.red} />
            <text x={20} y={28} fontFamily={FONT_MONO} fontSize={28} fontWeight={800} fill={C.red}>
              23S rRNA 核心
            </text>
            <text x={20} y={56} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
              直接执行肽键催化反应
            </text>

            <g transform="translate(330, 260)">
              <Rrna23SPocket scale={1.18} highlightU={coreU} a2451U={ribozymeU} idlePhase={slowIdle} />
            </g>

            {/* 核酶定性徽标（无圆角框，纯发丝线 + 2px 左侧红条 + 大号排版） */}
            <g transform="translate(0, 446)" opacity={px(ribozymeU)}>
              <line x1={0} y1={0} x2={640} y2={0} stroke={HAIRLINE} strokeWidth={1} />
              <rect x={0} y={14} width={4} height={74} fill={C.red} />
              <text x={22} y={54} fontFamily={FONT_CN} fontSize={40} fontWeight={900} fill={C.red}>
                核酶 · Ribozyme
              </text>
              <text x={22} y={84} fontFamily={FONT_CN} fontSize={19} fontWeight={700} fill={MUTED}>
                具有酶催化活性的 RNA 分子
              </text>
            </g>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S06–S08: 远古 RNA 世界向现代中心法则演化三步（持久 PathwayMap 舞台） ====================
  if (sid === 'S06' || sid === 'S07' || sid === 'S08') {
    const enterU = sid === 'S06' ? sub(u, 0, 0.32, easeOutCubic) : 1;

    // 顶部 PathwayMap 进度随三镜连贯推进：S06 (0 -> 0.56) -> S07 (0.56 -> 0.80) -> S08 (0.80 -> 1.0)
    const worldU = sid === 'S06' ? cueWindow(shot, u, 'world', 0.64, easeOutCubic, 0.36) : 1;
    const selfrepU = sid === 'S06' ? cueWindow(shot, u, 'selfrep', 0.64, easeOutCubic, 0.66) : 1;
    const catU = sid === 'S06' ? cueWindow(shot, u, 'catalysis', 0.6, easeOutCubic, 0.84) : 1;

    const guideU =
      sid === 'S07' ? cueWindow(shot, u, 'guide', 0.68, easeInOutCubic, 0.42) : sid === 'S08' ? 1 : 0;
    const coopU =
      sid === 'S07' ? cueWindow(shot, u, 'coop', 0.62, easeOutCubic, 0.8) : sid === 'S08' ? 1 : 0;

    const dnaU = sid === 'S08' ? cueWindow(shot, u, 'dna', 0.62, easeOutCubic, 0.36) : 0;
    const transU = sid === 'S08' ? cueWindow(shot, u, 'trans', 0.62, easeOutCubic, 0.54) : 0;
    const dogmaU = sid === 'S08' ? cueWindow(shot, u, 'dogma', 0.66, easeOutCubic, 0.84) : 0;

    const mapProgress =
      sid === 'S06'
        ? lerp(0.18, 0.58, worldU)
        : sid === 'S07'
          ? lerp(0.58, 0.82, guideU)
          : lerp(0.82, 1.0, dogmaU);

    const stations = [
      { x: 220, y: 72, label: '① 原始 RNA 自我复制', color: C.red },
      { x: 760, y: 72, label: '② RNA 指导蛋白合成', color: C.teal },
      { x: 1300, y: 72, label: '③ 现代中心法则', color: C.blue },
    ];

    const col1Opacity = sid === 'S06' ? 1 : 0.42;
    const col2Opacity = sid === 'S07' ? 1 : sid === 'S08' ? 0.45 : 0.14;
    const col3Opacity = sid === 'S08' ? 1 : 0.12;

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 顶部横向演化通路主轴（PathwayMap） */}
          <g transform="translate(200, 128)">
            <PathwayMap
              progress={mapProgress}
              stations={stations}
              width={1520}
              height={150}
              lineColor={C.ink}
              labelSize={22}
            />
          </g>

          {/* 水平极细发丝分隔线 */}
          <line x1={160} y1={300} x2={1760} y2={300} stroke={HAIRLINE} strokeWidth={1.2} />

          {/* ==================== 阶段一栏：原始 RNA 自我复制 + 催化 ==================== */}
          <g transform="translate(180, 340)" opacity={px(col1Opacity)}>
            <rect x={0} y={0} width={3} height={54} fill={C.red} />
            <text x={18} y={24} fontFamily={FONT_MONO} fontSize={16} fontWeight={800} fill={C.red}>
              STAGE 01 · RNA WORLD
            </text>
            <text x={18} y={50} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.ink}>
              原始 RNA 自我复制
            </text>

            {/* 单链 RNA 双重功能环形图示 */}
            <g transform="translate(230, 230)">
              {/* 自我复制环形箭头 */}
              <circle
                cx={0}
                cy={0}
                r={104}
                fill={rgba(C.red, 0.06)}
                stroke={C.red}
                strokeWidth={px(lerp(2, 4, selfrepU))}
                strokeDasharray="12 8"
                opacity={px(lerp(0.3, 1, selfrepU))}
              />
              {/* 折叠 RNA 链 */}
              <path
                d="M -54 14 C -44 -52, 44 -52, 54 14 C 60 48, 12 62, 0 38 C -14 62, -62 48, -54 14"
                fill="none"
                stroke={C.red}
                strokeWidth={6}
                strokeLinecap="round"
              />
              {/* 催化光点 */}
              <circle
                cx={0}
                cy={-34}
                r={px(lerp(8, 18, catU))}
                fill={C.yellow}
                stroke={C.ink}
                strokeWidth={2.5}
                opacity={px(lerp(0.35, 1, catU))}
              />
              <text
                x={0}
                y={144}
                textAnchor="middle"
                fontFamily={FONT_CN}
                fontSize={19}
                fontWeight={800}
                fill={C.red}
                opacity={px(selfrepU)}
              >
                存遗传信息 + 兼职催化
              </text>
            </g>
          </g>

          {/* 栏间极细竖线 1 */}
          <line x1={690} y1={336} x2={690} y2={820} stroke={HAIRLINE} strokeWidth={1} />

          {/* ==================== 阶段二栏：RNA 指导蛋白合成与协同复制 ==================== */}
          <g transform="translate(730, 340)" opacity={px(col2Opacity)}>
            <rect x={0} y={0} width={3} height={54} fill={C.teal} />
            <text x={18} y={24} fontFamily={FONT_MONO} fontSize={16} fontWeight={800} fill={C.teal}>
              STAGE 02 · CO-EVOLUTION
            </text>
            <text x={18} y={50} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.ink}>
              RNA 指导蛋白合成
            </text>

            <g transform="translate(230, 230)">
              {/* 左侧原始 RNA 模板 */}
              <path
                d="M -126 -30 Q -92 -66, -58 -30 T 10 -30"
                fill="none"
                stroke={C.red}
                strokeWidth={6}
                strokeLinecap="round"
              />
              <text x={-58} y={-68} textAnchor="middle" fontFamily={FONT_MONO} fontSize={18} fontWeight={800} fill={C.red}>
                RNA
              </text>

              {/* 指导合成弧线 -> 右侧折叠蛋白质 */}
              <line
                x1={-10}
                y1={-30}
                x2={px(lerp(-10, 62, guideU))}
                y2={-30}
                stroke={C.teal}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <polygon
                points="60,-39 78,-30 60,-21"
                fill={C.teal}
                opacity={px(guideU)}
              />

              {/* 高效折叠蛋白质 */}
              <g transform="translate(116, -30)" opacity={px(guideU)}>
                <circle cx={0} cy={0} r={34} fill={tint(C.teal, 0.28)} stroke={C.ink} strokeWidth={LW.line} />
                <path
                  d="M -16 -6 C -6 -20, 12 -16, 16 0 C 18 14, -4 20, -14 8"
                  fill="none"
                  stroke={C.teal}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <text x={0} y={54} textAnchor="middle" fontFamily={FONT_CN} fontSize={18} fontWeight={800} fill={C.teal}>
                  蛋白质
                </text>
              </g>

              {/* 双向协同反馈弧 */}
              <path
                d="M 106 24 C 66 92, -62 92, -92 16"
                fill="none"
                stroke={C.yellow}
                strokeWidth={4}
                strokeDasharray="7 5"
                opacity={px(coopU)}
              />
              <text
                x={0}
                y={144}
                textAnchor="middle"
                fontFamily={FONT_CN}
                fontSize={19}
                fontWeight={800}
                fill={C.teal}
                opacity={px(coopU)}
              >
                RNA 与蛋白协同复制
              </text>
            </g>
          </g>

          {/* 栏间极细竖线 2 */}
          <line x1={1230} y1={336} x2={1230} y2={820} stroke={HAIRLINE} strokeWidth={1} />

          {/* ==================== 阶段三栏：DNA → RNA → 蛋白质 现代中心法则 ==================== */}
          <g transform="translate(1270, 340)" opacity={px(col3Opacity)}>
            <rect x={0} y={0} width={3} height={54} fill={C.blue} />
            <text x={18} y={24} fontFamily={FONT_MONO} fontSize={16} fontWeight={800} fill={C.blue}>
              STAGE 03 · CENTRAL DOGMA
            </text>
            <text x={18} y={50} fontFamily={FONT_CN} fontSize={24} fontWeight={800} fill={C.ink}>
              现代细胞中心法则
            </text>

            <g transform="translate(230, 146)">
              {/* DNA 双链 + 自我复制弧 */}
              <MiniDnaHelix x={0} y={0} opacity={lerp(0.3, 1, dnaU)} active={dnaU} />
              <text
                x={0}
                y={-34}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={22}
                fontWeight={900}
                fill={C.blue}
                opacity={px(lerp(0.3, 1, dnaU))}
              >
                DNA（稳定存储·复制）
              </text>

              {/* 转录箭头 */}
              <line
                x1={0}
                y1={28}
                x2={0}
                y2={px(lerp(28, 76, transU))}
                stroke={C.ink}
                strokeWidth={3}
              />
              <polygon points="-8,72 8,72 0,86" fill={C.ink} opacity={px(transU)} />
              <text
                x={20}
                y={62}
                fontFamily={FONT_CN}
                fontSize={16}
                fontWeight={700}
                fill={MUTED}
                opacity={px(transU)}
              >
                转录
              </text>

              {/* RNA 中转 */}
              <text
                x={0}
                y={114}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={24}
                fontWeight={900}
                fill={C.red}
                opacity={px(lerp(0.25, 1, transU))}
              >
                RNA
              </text>

              {/* 翻译箭头 */}
              <line
                x1={0}
                y1={128}
                x2={0}
                y2={px(lerp(128, 174, dogmaU))}
                stroke={C.ink}
                strokeWidth={3}
              />
              <polygon points="-8,170 8,170 0,184" fill={C.ink} opacity={px(dogmaU)} />
              <text
                x={20}
                y={162}
                fontFamily={FONT_CN}
                fontSize={16}
                fontWeight={700}
                fill={MUTED}
                opacity={px(dogmaU)}
              >
                翻译
              </text>

              {/* 蛋白质 */}
              <text
                x={0}
                y={216}
                textAnchor="middle"
                fontFamily={FONT_CN}
                fontSize={24}
                fontWeight={900}
                fill={C.teal}
                opacity={px(lerp(0.25, 1, dogmaU))}
              >
                蛋白质
              </text>

              {/* 中心法则总览条 */}
              <text
                x={0}
                y={268}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={20}
                fontWeight={800}
                fill={C.blue}
                opacity={px(dogmaU)}
              >
                DNA → RNA → 蛋白质
              </text>
            </g>
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S09: 片尾定格（活化石回扣 + 暖金 rRNA 核心 + 三行极简金句） ====================
  const splitU = cueWindow(shot, u, 'split', 0.64, easeOutCubic, 0.24);
  const rrnaU = cueWindow(shot, u, 'rrna', 0.66, easeOutCubic, 0.68);
  const fossilU = cueWindow(shot, u, 'fossil', 0.66, easeOutCubic, 0.88);
  const cx = 640;
  const cy = 468;

  return (
    <BauhausStage timeline={timeline}>
      <g>
        {/* 左侧半剖核糖体定格：外围退暗，中央 23S rRNA 核酶核心绽放暖金光晕 */}
        <g transform={`translate(${cx}, ${cy})`}>
          <g opacity={px(lerp(0.92, 0.42, rrnaU))}>
            <RibosomeCutaway
              width={560}
              height={472}
              variant="70S"
              viewMode="cutaway"
              state="assembled"
              idlePhase={slowIdle}
            />
          </g>

          <circle
            cx={0}
            cy={-16}
            r={px(lerp(26, 98, rrnaU))}
            fill={rgba(C.yellow, 0.32 * rrnaU)}
            stroke={C.red}
            strokeWidth={3.5}
            opacity={px(rrnaU)}
          />
          <circle
            cx={0}
            cy={-16}
            r={px(lerp(12, 48, fossilU))}
            fill={mix(C.red, C.yellow, 0.4)}
            stroke={C.ink}
            strokeWidth={LW.line}
            opacity={px(rrnaU)}
          />
          <text
            x={0}
            y={-9}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize={18}
            fontWeight={900}
            fill={C.paper}
            opacity={px(rrnaU)}
          >
            rRNA
          </text>
        </g>

        {/* 右侧极简三行收束金句（无框发丝线 + 3px 左侧红条） */}
        <g transform="translate(1060, 270)">
          <rect
            x={0}
            y={0}
            width={3}
            height={360}
            fill={C.red}
            opacity={px(sub(u, 0.08, 0.45, easeOutCubic))}
          />
          {[
            {
              k: '18.4–23.5 Å 无蛋白禁区',
              sub: 'L3 · L10e · L4 · L2 全部远离催化核心',
              col: C.blue,
              p: splitU,
            },
            {
              k: '23S rRNA · A2451 催化',
              sub: '核糖体本质上是核酶（ribozyme）',
              col: C.red,
              p: rrnaU,
            },
            {
              k: '远古 RNA 世界的活化石',
              sub: '原始 RNA 自我复制 → 现代中心法则',
              col: C.teal,
              p: fossilU,
            },
          ].map((row, idx) => (
            <g
              key={row.k}
              transform={`translate(28, ${idx * 126})`}
              opacity={px(row.p)}
            >
              <text
                x={0}
                y={36}
                fontFamily={FONT_CN}
                fontSize={34}
                fontWeight={900}
                fill={row.col}
              >
                {row.k}
              </text>
              <text
                x={0}
                y={70}
                fontFamily={FONT_CN}
                fontSize={20}
                fontWeight={600}
                fill={MUTED}
              >
                {row.sub}
              </text>
              {idx < 2 && (
                <line x1={0} y1={98} x2={580} y2={98} stroke={HAIRLINE} strokeWidth={1} />
              )}
            </g>
          ))}
        </g>
      </g>
    </BauhausStage>
  );
};
