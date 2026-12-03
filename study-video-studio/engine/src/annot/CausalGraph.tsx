import React from 'react';
import { px, clamp } from '../lib/anim';
import { useStageTheme } from '../stage/ThemeTokenContext';

/**
 * 因果 / 关系图（去盒化细线风格，自适应 StageThemeContext）：
 * - activate：实线 + 主题强调色箭头
 * - inhibit：虚线 + 主题次级强调色平头抑制符
 */
export type CausalNode = { id: string; label: string; x: number; y: number; color?: string };
export type CausalEdge = {
  from: string;
  to: string;
  label?: string;
  kind?: 'activate' | 'inhibit';
  /** 曲线弯曲量，正负决定往哪边鼓，默认 0.18 */
  bend?: number;
};

export type CausalGraphProps = {
  progress: number;
  nodes: CausalNode[];
  edges: CausalEdge[];
  width?: number;
  height?: number;
  labelSize?: number;
};

export const CausalGraph: React.FC<CausalGraphProps> = ({
  progress,
  nodes,
  edges,
  width = 640,
  height = 540,
  labelSize = 18,
}) => {
  const theme = useStageTheme();
  const p = clamp(progress);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const R = Math.max(22, Math.min(width, height) * 0.062);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* 边：细线因果箭头 */}
      {edges.map((e, i) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) return null;

        const appear = clamp((p - 0.3 - i * 0.13) / 0.24);
        if (appear <= 0.002) return null;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;

        const sx = a.x + ux * (R + 6);
        const sy = a.y + uy * (R + 6);
        const ex = b.x - ux * (R + 12);
        const ey = b.y - uy * (R + 12);

        const bend = (e.bend ?? 0.18) * len;
        const cx = (sx + ex) / 2 - uy * bend;
        const cy = (sy + ey) / 2 + ux * bend;

        const isInhibit = e.kind === 'inhibit';
        const color = isInhibit ? theme.accent2 : theme.accent;

        const tx = ex - cx;
        const ty = ey - cy;
        const tl = Math.hypot(tx, ty) || 1;
        const nx = tx / tl;
        const ny = ty / tl;
        const head = 10;

        const midX = (sx + 2 * cx + ex) / 4;
        const midY = (sy + 2 * cy + ey) / 4;

        return (
          <g key={`${e.from}-${e.to}-${i}`} opacity={Math.min(1, appear * 2)}>
            <path
              d={`M ${px(sx)} ${px(sy)} Q ${px(cx)} ${px(cy)} ${px(ex)} ${px(ey)}`}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinecap="butt"
              strokeDasharray={isInhibit ? '6 6' : undefined}
              pathLength={isInhibit ? undefined : 1}
              strokeDashoffset={isInhibit ? undefined : 1 - appear}
            />
            {isInhibit ? (
              <line
                x1={px(ex - ny * head)}
                y1={px(ey + nx * head)}
                x2={px(ex + ny * head)}
                y2={px(ey - nx * head)}
                stroke={color}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            ) : (
              <polygon
                points={`${px(ex)} ${px(ey)} ${px(ex - nx * head - ny * head * 0.55)} ${
                  ey - ny * head + nx * head * 0.55
                } ${px(ex - nx * head + ny * head * 0.55)} ${ey - ny * head - nx * head * 0.55}`}
                fill={color}
              />
            )}
            {e.label && (
              <text
                x={midX}
                y={midY - 8}
                textAnchor="middle"
                fontFamily={theme.fontMono}
                fontSize={labelSize * 0.84}
                fontWeight={600}
                fill={color}
                opacity={appear}
              >
                {e.label}
              </text>
            )}
          </g>
        );
      })}

      {/* 节点：细线空心圆环 + 通透底 */}
      {nodes.map((n, i) => {
        const appear = clamp((p - i * 0.09) / 0.2);
        if (appear <= 0) return null;
        const color = n.color ?? theme.accent;
        return (
          <g key={n.id} opacity={appear}>
            <circle
              cx={n.x}
              cy={n.y}
              r={R * appear}
              fill={theme.bg}
              fillOpacity={0.85}
              stroke={color}
              strokeWidth={2}
            />
            <text
              x={n.x}
              y={n.y + labelSize * 0.36}
              textAnchor="middle"
              fontFamily={theme.fontBody}
              fontSize={labelSize}
              fontWeight={700}
              fill={theme.ink}
            >
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
