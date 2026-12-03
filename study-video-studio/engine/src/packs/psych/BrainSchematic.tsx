import React from 'react';
import { clamp, px } from '../../lib/anim';
import { SignalBeam } from '../../motion';
import { PSYCH_C, PSYCH_FONT } from './theme';

export type BrainRoiId =
  | 'Retina'
  | 'LGN'
  | 'V1'
  | 'MT'
  | 'SC'
  | 'Pulvinar'
  | 'Amygdala'
  | 'PFC'
  | 'ACC'
  | 'Striatum'
  | 'Cerebellum'
  | 'Insula'
  | 'DMN';

export interface BrainPathway {
  id: string;
  nodes: BrainRoiId[];
  color: string;
  label?: string;
  dashed?: boolean;
  brokenAfterIndex?: number; // 若通路在某节点后受损断裂，自动画陶土红断口标记！
  progress?: number;
  pulsePhase?: number; // 可选：0..1 循环神经冲动相位
}

export interface BrainSchematicProps {
  width?: number;
  height?: number;
  title?: string;
  /** 需要高亮的脑区 ROI ID 列表 */
  highlight?: Partial<Record<BrainRoiId, { color?: string; label?: string }>>;
  /** 受损脑区（绘制陶土红斜线/病灶圈） */
  lesions?: BrainRoiId[];
  /** 跨脑区动态信号通路 */
  pathways?: BrainPathway[];
  /** 确定性 0..1 循环相位（传入 useElasticTimeline().idlePhase 即可让完好通路持续流动脉冲） */
  idlePhase?: number;
  showEye?: boolean;
  showLegend?: boolean;
}

interface RoiMeta {
  x: number;
  y: number;
  r: number;
  cn: string;
  short: string;
  labelDx: number;
  labelDy: number;
}

/**
 * 精修矢状面/外侧透视标准化脑区坐标系（920 × 540 逻辑画布，左侧面朝前、右侧枕叶在后）
 */
const ROI_MAP: Record<BrainRoiId, RoiMeta> = {
  Retina:     { x: 112, y: 274, r: 22, cn: '视网膜',     short: 'Retina',     labelDx: -6,  labelDy: 46 },
  PFC:        { x: 256, y: 186, r: 26, cn: '前额叶',     short: 'PFC',        labelDx: -36, labelDy: -40 },
  ACC:        { x: 382, y: 174, r: 21, cn: '前扣带回',   short: 'ACC',        labelDx: 0,   labelDy: -36 },
  Insula:     { x: 374, y: 256, r: 19, cn: '岛叶',       short: 'Insula',     labelDx: -50, labelDy: -28 },
  Striatum:   { x: 432, y: 238, r: 21, cn: '纹状体',     short: 'Striatum',   labelDx: 0,   labelDy: -34 },
  Amygdala:   { x: 422, y: 344, r: 20, cn: '杏仁核',     short: 'Amygdala',   labelDx: -16, labelDy: 40 },
  LGN:        { x: 468, y: 250, r: 19, cn: '外侧膝状体', short: 'LGN',        labelDx: -12, labelDy: -32 },
  Pulvinar:   { x: 572, y: 294, r: 19, cn: '丘脑枕',     short: 'Pulvinar',   labelDx: 22,  labelDy: 42 },
  SC:         { x: 534, y: 372, r: 19, cn: '上丘',       short: 'SC',         labelDx: 0,   labelDy: 38 },
  DMN:        { x: 566, y: 158, r: 22, cn: '默认网络',   short: 'DMN',        labelDx: 0,   labelDy: -34 },
  MT:         { x: 682, y: 216, r: 21, cn: '运动视区',   short: 'MT / V5',    labelDx: 0,   labelDy: -34 },
  V1:         { x: 778, y: 274, r: 24, cn: '初级视皮层', short: 'V1',         labelDx: 6,   labelDy: 46 },
  Cerebellum: { x: 676, y: 404, r: 28, cn: '小脑',       short: 'Cerebellum', labelDx: 12,  labelDy: 44 },
};

function quadPoint(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  t: number,
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * ax + 2 * mt * t * cx + t * t * bx,
    mt * mt * ay + 2 * mt * t * cy + t * t * by,
  ];
}

/**
 * 出版级无框期刊风脑区 ROI 矢量图谱（Nature Reviews 风格）：
 * - 直接落于 #FAF9F6 暖白纸面（无外框圆角盒）
 * - 支持病灶（Lesion）标识 + 确定性跨脑区流动脉冲（SignalBeam + 莫兰迪神经冲动微粒）
 */
export const BrainSchematic: React.FC<BrainSchematicProps> = ({
  width = 920,
  height = 540,
  title,
  highlight = {},
  lesions = [],
  pathways = [],
  idlePhase,
  showEye = true,
  showLegend = true,
}) => {
  const lesionSet = new Set(lesions);
  const activeRois = new Set<BrainRoiId>([
    ...(Object.keys(highlight) as BrainRoiId[]),
    ...lesions,
    ...pathways.flatMap((p) => p.nodes),
  ]);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 920 540"
      style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}
    >
      {title ? (
        <g>
          <text x={24} y={32} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={19} fontWeight={800}>
            {title}
          </text>
          <line x1={24} y1={42} x2={896} y2={42} stroke={PSYCH_C.hairline} strokeWidth={1} />
        </g>
      ) : null}

      {/* 大脑外侧+内侧极简学术解剖轮廓（面向左侧，直接融于暖纸面） */}
      <g>
        {/* 脑干 */}
        <path
          d="M 526 356 C 530 404, 542 448, 558 486 L 604 486 C 594 446, 592 404, 594 360 Z"
          fill="#EDE8DC"
          stroke="rgba(28, 36, 48, 0.28)"
          strokeWidth={1.8}
        />
        {/* 小脑轮廓 */}
        <path
          d="M 596 364 C 632 346, 706 346, 738 380 C 756 402, 742 442, 696 452 C 646 462, 596 438, 592 402 Z"
          fill="#EAE4D6"
          stroke="rgba(28, 36, 48, 0.30)"
          strokeWidth={1.8}
        />
        {/* 小脑精致叶纹 */}
        <path
          d="M 616 392 Q 668 380, 720 394 M 618 412 Q 668 402, 718 416 M 628 430 Q 672 422, 706 432"
          fill="none"
          stroke="rgba(28, 36, 48, 0.14)"
          strokeWidth={1.5}
          strokeLinecap="round"
        />

        {/* 大脑皮层主轮廓 */}
        <path
          d="M 218 258 C 194 218, 206 148, 266 106 C 334 58, 464 46, 586 64 C 700 82, 796 146, 820 226 C 836 280, 814 338, 756 356 C 708 370, 646 354, 594 358 C 542 362, 500 384, 444 378 C 386 372, 344 334, 304 316 C 264 298, 234 286, 218 258 Z"
          fill="#F4F0E6"
          stroke="rgba(28, 36, 48, 0.36)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* 优雅皮层沟回细线（低对比装饰） */}
        <g fill="none" stroke="rgba(28, 36, 48, 0.11)" strokeWidth={1.6} strokeLinecap="round">
          <path d="M 304 128 C 350 132, 386 154, 408 192" />
          <path d="M 468 78 C 482 118, 476 164, 456 206" />
          <path d="M 606 94 C 618 134, 608 178, 586 210" />
          <path d="M 712 146 C 724 184, 712 222, 686 250" />
          <path d="M 318 270 C 378 264, 448 274, 514 294" />
        </g>

        {/* 丘脑/皮层下结构极细虚线轮廓 */}
        <ellipse
          cx={518}
          cy={306}
          rx={106}
          ry={74}
          fill="rgba(30, 58, 95, 0.035)"
          stroke="rgba(30, 58, 95, 0.16)"
          strokeDasharray="4 4"
          strokeWidth={1.2}
        />
        <text
          x={456}
          y={434}
          textAnchor="middle"
          fill="rgba(90, 101, 119, 0.78)"
          stroke={PSYCH_C.bg}
          strokeWidth={4}
          paintOrder="stroke"
          fontFamily={PSYCH_FONT.cn}
          fontSize={12.5}
          fontWeight={600}
        >
          皮层下核团区
        </text>
      </g>

      {/* 眼球与视网膜（左侧） */}
      {showEye ? (
        <g>
          <circle cx={112} cy={274} r={34} fill={PSYCH_C.bg} stroke="rgba(28, 36, 48, 0.36)" strokeWidth={2} />
          <path d="M 80 258 C 72 268, 72 280, 80 290" fill="none" stroke={PSYCH_C.navy} strokeWidth={2.8} strokeLinecap="round" />
          <circle cx={88} cy={274} r={6.5} fill={PSYCH_C.navy} opacity={0.85} />
          <path d="M 134 252 A 28 28 0 0 1 134 296" fill="none" stroke={PSYCH_C.amber} strokeWidth={3} strokeLinecap="round" />
        </g>
      ) : null}

      {/* 动态跨脑区信号通路（含确定性莫兰迪行进冲动） */}
      {pathways.map((pw, pwIdx) => {
        const prog = clamp(pw.progress ?? 1, 0, 1);
        if (prog <= 0.01 || pw.nodes.length < 2) return null;
        const segCount = pw.nodes.length - 1;

        return (
          <g key={pw.id}>
            {pw.nodes.slice(0, -1).map((fromId, idx) => {
              const toId = pw.nodes[idx + 1];
              const a = ROI_MAP[fromId];
              const b = ROI_MAP[toId];
              const segP = clamp(prog * segCount - idx, 0, 1);
              if (segP <= 0.01) return null;
              const isBroken = pw.brokenAfterIndex !== undefined && idx >= pw.brokenAfterIndex;
              const drawP = isBroken ? Math.min(segP, 0.62) : segP;
              const cx = (a.x + b.x) / 2;
              const cy = (a.y + b.y) / 2 + (idx % 2 === 0 ? -18 : 18);

              // De Casteljau subdivision so growing curve stays fixed on its final arc
              const qx = a.x + (cx - a.x) * drawP;
              const qy = a.y + (cy - a.y) * drawP;
              const [tx, ty] = quadPoint(a.x, a.y, cx, cy, b.x, b.y, drawP);
              const partialD = `M ${px(a.x)} ${px(a.y)} Q ${px(qx)} ${px(qy)} ${px(tx)} ${px(ty)}`;
              const fullD = `M ${px(a.x)} ${px(a.y)} Q ${px(cx)} ${px(cy)} ${px(b.x)} ${px(b.y)}`;

              const rawPhase = pw.pulsePhase ?? idlePhase ?? prog;
              const segPulse = (rawPhase * 1.35 + idx * 0.27 + pwIdx * 0.15) % 1;
              const [dotX, dotY] = quadPoint(a.x, a.y, cx, cy, b.x, b.y, segPulse);

              return (
                <g key={`${pw.id}-${idx}`}>
                  {!isBroken && segP >= 0.96 ? (
                    <>
                      <SignalBeam
                        d={fullD}
                        u={segPulse}
                        color={pw.color}
                        strokeWidth={3.8}
                        pulseLength={0.3}
                        baseOpacity={0.34}
                        repeat
                      />
                      <circle cx={px(dotX)} cy={px(dotY)} r={8.5} fill={pw.color} fillOpacity={0.18} />
                      <circle cx={px(dotX)} cy={px(dotY)} r={4.5} fill={pw.color} stroke={PSYCH_C.bg} strokeWidth={1.6} />
                    </>
                  ) : (
                    <>
                      <path
                        d={partialD}
                        fill="none"
                        stroke={pw.color}
                        strokeWidth={3.8}
                        strokeLinecap="round"
                        strokeDasharray={pw.dashed || isBroken ? '7 5' : undefined}
                        opacity={isBroken ? 0.72 : 0.88}
                      />
                      {!isBroken && segP < 0.96 ? (
                        <circle cx={px(tx)} cy={px(ty)} r={5.5} fill={pw.color} stroke={PSYCH_C.bg} strokeWidth={1.8} />
                      ) : null}
                    </>
                  )}

                  {/* 断口警示符 */}
                  {isBroken && segP > 0.55 ? (
                    <g transform={`translate(${px(tx)}, ${px(ty)})`}>
                      <circle r={10.5} fill={PSYCH_C.terracotta} stroke={PSYCH_C.bg} strokeWidth={1.8} />
                      <path
                        d="M -4 -4 L 4 4 M 4 -4 L -4 4"
                        stroke={PSYCH_C.bg}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                      />
                    </g>
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* 活跃脑区 ROI 节点与暖纸描边标注 */}
      {Array.from(activeRois).map((id) => {
        const m = ROI_MAP[id];
        const hi = highlight[id];
        const isLesion = lesionSet.has(id);
        const col = isLesion ? PSYCH_C.terracotta : (hi?.color || PSYCH_C.navy);
        return (
          <g key={id}>
            <circle cx={m.x} cy={m.y} r={m.r + 6} fill={col} fillOpacity={isLesion ? 0.18 : 0.11} />
            <circle
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={isLesion ? '#F8EAE5' : PSYCH_C.bg}
              stroke={col}
              strokeWidth={isLesion ? 2.8 : 2.4}
              strokeDasharray={isLesion ? '4 3' : undefined}
            />
            {isLesion ? (
              <path
                d={`M ${m.x - 8} ${m.y - 8} L ${m.x + 8} ${m.y + 8} M ${m.x + 8} ${m.y - 8} L ${m.x - 8} ${m.y + 8}`}
                stroke={PSYCH_C.terracotta}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            ) : (
              <circle cx={m.x} cy={m.y} r={5.5} fill={col} />
            )}

            <g transform={`translate(${m.x + m.labelDx}, ${m.y + m.labelDy})`}>
              <text
                textAnchor="middle"
                fill={isLesion ? PSYCH_C.terracotta : PSYCH_C.ink}
                stroke={PSYCH_C.bg}
                strokeWidth={5.5}
                paintOrder="stroke"
                fontFamily={PSYCH_FONT.cn}
                fontSize={14.5}
                fontWeight={800}
              >
                {hi?.label || `${m.cn} (${m.short})`}
              </text>
            </g>
          </g>
        );
      })}

      {/* 通路左下角无框图例（细顶线分隔） */}
      {showLegend && pathways.some((p) => p.label) ? (
        <g transform="translate(24, 504)">
          <line x1={0} y1={-16} x2={872} y2={-16} stroke={PSYCH_C.hairline} strokeWidth={1} />
          {pathways
            .filter((p) => p.label)
            .map((p, i) => (
              <g key={p.id} transform={`translate(${i * 276}, 0)`}>
                <line
                  x1={0}
                  y1={0}
                  x2={24}
                  y2={0}
                  stroke={p.color}
                  strokeWidth={3.5}
                  strokeDasharray={p.dashed ? '6 4' : undefined}
                />
                <text x={32} y={4.5} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.cn} fontSize={13.5} fontWeight={700}>
                  {p.label}
                </text>
              </g>
            ))}
        </g>
      ) : null}
    </svg>
  );
};
