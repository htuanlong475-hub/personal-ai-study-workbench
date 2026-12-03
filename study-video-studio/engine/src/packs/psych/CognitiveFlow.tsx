import React from 'react';
import { clamp, easeOutCubic, px } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface CogNode {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  subtitle?: string;
  color?: string;
}

export interface CogEdge {
  from: string;
  to: string;
  label?: string;
  color?: string;
  dashed?: boolean;
  progress?: number;
}

export interface CognitiveFlowProps {
  width?: number;
  height?: number;
  title?: string;
  nodes: CogNode[];
  edges: CogEdge[];
  progress?: number;
}

/**
 * 暖白学术期刊风无框认知架构图：
 * - 零外框圆角盒：直接落于 #FAF9F6 暖白纸面
 * - 节点采用极细 Hairline 边框 + 2.5px 左侧语义竖线（无圆角卡片盒），连线标注使用纸色描边护栏
 * - 注：通用因果网络也可直接选用 `../../annot` 的 `CausalGraph`
 */
export const CognitiveFlow: React.FC<CognitiveFlowProps> = ({
  width = 960,
  height = 500,
  title,
  nodes,
  edges,
  progress = 1,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const p = clamp(progress, 0, 1);
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', height: '100%' }}>
      <defs>
        <marker id={`arr-${uid}`} markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill={PSYCH_C.ink} fillOpacity={0.75} />
        </marker>
      </defs>

      {title ? (
        <g>
          <text x={16} y={30} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={19} fontWeight={800}>
            {title}
          </text>
          <line x1={16} y1={42} x2={width - 16} y2={42} stroke={PSYCH_C.hairline} strokeWidth={1} />
        </g>
      ) : null}

      {/* 机制连线 */}
      {edges.map((e, i) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) return null;
        const ep = easeOutCubic(clamp(e.progress ?? p, 0, 1));
        if (ep <= 0.02) return null;
        const col = e.color || PSYCH_C.navy;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const padA = Math.min((a.w ?? 200) * 0.48, dist * 0.36);
        const padB = Math.min((b.w ?? 200) * 0.5, dist * 0.36);
        const x1 = a.x + (dx / dist) * padA;
        const y1 = a.y + (dy / dist) * padA;
        const x2 = b.x - (dx / dist) * padB;
        const y2 = b.y - (dy / dist) * padB;
        const cx = x1 + (x2 - x1) * ep;
        const cy = y1 + (y2 - y1) * ep;
        return (
          <g key={i} opacity={ep}>
            <line
              x1={px(x1)}
              y1={px(y1)}
              x2={px(cx)}
              y2={px(cy)}
              stroke={col}
              strokeWidth={2.4}
              strokeDasharray={e.dashed ? '6 5' : undefined}
              markerEnd={`url(#arr-${uid})`}
            />
            {e.label && ep > 0.65 ? (
              <g transform={`translate(${px((x1 + x2) / 2)}, ${px((y1 + y2) / 2 - 12)})`}>
                <text
                  textAnchor="middle"
                  y={3}
                  fill={col}
                  stroke={PSYCH_C.bg}
                  strokeWidth={6}
                  paintOrder="stroke"
                  fontFamily={PSYCH_FONT.cn}
                  fontSize={13.5}
                  fontWeight={700}
                >
                  {e.label}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}

      {/* 无框细线节点（2.5px 左竖线 + 1px 极细边线） */}
      {nodes.map((n, i) => {
        const np = easeOutCubic(clamp((p * 1.4 - i * 0.12) / 0.5, 0, 1));
        if (np <= 0.01) return null;
        const w = n.w ?? 210;
        const h = n.h ?? 82;
        const col = n.color || PSYCH_C.navy;
        return (
          <g key={n.id} transform={`translate(${px(n.x - w / 2)}, ${px(n.y - h / 2)})`} opacity={np}>
            <rect x={0} y={0} width={w} height={h} rx={2} fill={PSYCH_C.bg} stroke={PSYCH_C.border} strokeWidth={1} />
            <rect x={0} y={0} width={3} height={h} fill={col} />
            <text
              x={w / 2 + 2}
              y={n.subtitle ? 36 : h / 2 + 6}
              textAnchor="middle"
              fill={PSYCH_C.ink}
              fontFamily={PSYCH_FONT.cn}
              fontSize={18}
              fontWeight={800}
            >
              {n.title}
            </text>
            {n.subtitle ? (
              <text x={w / 2 + 2} y={62} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={13.5}>
                {n.subtitle}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
};
