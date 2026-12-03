import React from 'react';
import { clamp, hash, px } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface DDMAccumulatorProps {
  width?: number;
  height?: number;
  title?: string;
  drift?: number;       // 漂移率 v（正值朝上边界）
  boundary?: number;    // 阈值宽度 a（默认 1.0）
  startBias?: number;   // 起始偏置 z ∈ [-0.6, 0.6]
  upperLabel?: string;
  lowerLabel?: string;
  progress?: number;
  trialSeeds?: number[];
}

/**
 * 漂移扩散模型（DDM）证据累加器与反应时分布示意图（无外框 Booktabs 版，确定性伪随机路径）
 */
export const DDMAccumulator: React.FC<DDMAccumulatorProps> = ({
  width = 860,
  height = 460,
  title = '漂移扩散模型（DDM）：噪声证据累加至决策边界',
  drift = 0.68,
  boundary = 1.0,
  startBias = 0.0,
  upperLabel = '选项 A（正确边界 +a）',
  lowerLabel = '选项 B（错误边界 -a）',
  progress = 1,
  trialSeeds = [11, 29, 47, 83],
}) => {
  const p = clamp(progress, 0, 1);
  const pad = { left: 80, right: 32, top: 72, bottom: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const mapX = (t: number) => pad.left + t * plotW;
  const mapY = (v: number) => pad.top + ((boundary - v) / (2 * boundary)) * plotH;

  const steps = 90;
  const traces = trialSeeds.map((seed, tIdx) => {
    const pts: Array<[number, number]> = [[0, startBias]];
    let y = startBias;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const noise = (hash(i + tIdx * 131, seed) - 0.5) * 0.28;
      y += drift * 0.028 + noise;
      if (y >= boundary) {
        pts.push([t, boundary]);
        break;
      }
      if (y <= -boundary) {
        pts.push([t, -boundary]);
        break;
      }
      pts.push([t, y]);
    }
    return { seed, pts, hitTop: pts[pts.length - 1][1] >= boundary - 0.01 };
  });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', height: '100%' }}>
      <text x={12} y={30} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={18.5} fontWeight={800}>
        {title}
      </text>
      <line x1={12} y1={42} x2={width - 12} y2={42} stroke={PSYCH_C.ink} strokeOpacity={0.75} strokeWidth={1.5} />

      {/* 上下决策边界 */}
      <line x1={pad.left} y1={pad.top} x2={pad.left + plotW} y2={pad.top} stroke={PSYCH_C.sage} strokeWidth={2.6} />
      <text x={pad.left + 8} y={pad.top - 10} fill={PSYCH_C.sage} fontFamily={PSYCH_FONT.cn} fontSize={14} fontWeight={700}>
        {upperLabel}
      </text>

      <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke={PSYCH_C.terracotta} strokeWidth={2.6} />
      <text x={pad.left + 8} y={pad.top + plotH + 22} fill={PSYCH_C.terracotta} fontFamily={PSYCH_FONT.cn} fontSize={14} fontWeight={700}>
        {lowerLabel}
      </text>

      {/* 中线与起点 z */}
      <line x1={pad.left} y1={px(mapY(0))} x2={pad.left + plotW} y2={px(mapY(0))} stroke={PSYCH_C.hairline} strokeDasharray="5 5" />
      <circle cx={pad.left} cy={px(mapY(startBias))} r={5.5} fill={PSYCH_C.amber} />
      <text x={pad.left - 14} y={px(mapY(startBias) + 5)} textAnchor="end" fill={PSYCH_C.amber} fontFamily={PSYCH_FONT.mono} fontSize={14} fontWeight={800}>
        z
      </text>

      {/* 平均漂移率箭头 v */}
      <line
        x1={pad.left}
        y1={px(mapY(startBias))}
        x2={px(mapX(0.55 * p))}
        y2={px(mapY(clamp(startBias + drift * 0.9 * p, -boundary, boundary)))}
        stroke={PSYCH_C.navy}
        strokeWidth={3.2}
        strokeDasharray="8 5"
      />
      <text x={px(mapX(0.28))} y={px(mapY(startBias + drift * 0.55) - 10)} fill={PSYCH_C.navy} fontFamily={PSYCH_FONT.cn} fontSize={14.5} fontWeight={800}>
        漂移率 v（信息提取速度）
      </text>

      {/* 多条确定性随机游走证据轨迹 */}
      {traces.map((tr, idx) => {
        const count = Math.max(2, Math.round(p * tr.pts.length));
        const subPts = tr.pts.slice(0, count);
        const d = subPts.map(([t, v], i) => `${i === 0 ? 'M' : 'L'} ${px(mapX(t))} ${px(mapY(v))}`).join(' ');
        const last = subPts[subPts.length - 1];
        const col = idx === 0 ? PSYCH_C.navy : tr.hitTop ? PSYCH_C.sage : PSYCH_C.terracotta;
        return (
          <g key={tr.seed} opacity={idx === 0 ? 0.95 : 0.42}>
            <path d={d} fill="none" stroke={col} strokeWidth={idx === 0 ? 3 : 1.8} strokeLinejoin="round" />
            {idx === 0 ? <circle cx={px(mapX(last[0]))} cy={px(mapY(last[1]))} r={5} fill={col} /> : null}
          </g>
        );
      })}

      <text x={pad.left + plotW / 2} y={height - 14} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={14}>
        决策反应时间 Time →
      </text>
    </svg>
  );
};
