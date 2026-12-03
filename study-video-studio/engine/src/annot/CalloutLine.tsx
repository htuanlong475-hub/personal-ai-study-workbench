import React from 'react';
import { clamp, lerp, px } from '../lib/anim';
import { useStageTheme } from '../stage/ThemeTokenContext';

/**
 * 引线标注（去盒化瑞士编辑排版）：
 * 一根 45° 折线从锚点引出，水平延伸作为文字基线，无厚重边框盒。
 */
export type CalloutLineProps = {
  progress: number;
  /** 指向对象上的哪个点（相对画布） */
  anchor: { x: number; y: number };
  label: string;
  /** 标签放在左侧还是右侧 */
  side?: 'left' | 'right';
  /** 引线水平段长度 */
  run?: number;
  /** 引线斜段高度 */
  rise?: number;
  width?: number;
  height?: number;
  color?: string;
  fontSize?: number;
};

export const CalloutLine: React.FC<CalloutLineProps> = ({
  progress,
  anchor,
  label,
  side = 'right',
  run = 120,
  rise = 90,
  width = 640,
  height = 540,
  color,
  fontSize = 22,
}) => {
  const theme = useStageTheme();
  const ink = color ?? theme.ink;
  const p = clamp(progress);
  const dir = side === 'right' ? 1 : -1;

  const textW = label.length * fontSize * 1.02;
  const shelfW = textW + fontSize * 0.9;

  const p1 = anchor;
  const p2 = { x: anchor.x + dir * rise, y: anchor.y - rise };
  const p3 = { x: p2.x + dir * run, y: p2.y };
  const p4 = { x: p3.x + dir * shelfW, y: p3.y };

  const lineT = clamp(p / 0.55);
  const labelT = clamp((p - 0.35) / 0.4);
  const dotT = clamp((p - 0.7) / 0.3);

  const pts = [p1, p2, p3, p4];
  const segLen = [
    Math.hypot(p2.x - p1.x, p2.y - p1.y),
    Math.hypot(p3.x - p2.x, p3.y - p2.y),
    Math.hypot(p4.x - p3.x, p4.y - p3.y),
  ];
  const totalLen = segLen.reduce((a, b) => a + b, 0);
  let drawn = totalLen * lineT;
  const path: string[] = [`M ${px(p1.x)} ${px(p1.y)}`];
  for (let i = 0; i < 3; i++) {
    if (drawn <= 0) break;
    const take = Math.min(drawn, segLen[i]);
    const k = segLen[i] === 0 ? 0 : take / segLen[i];
    const next = pts[i + 1];
    const cur = pts[i];
    path.push(`L ${px(lerp(cur.x, next.x, k))} ${px(lerp(cur.y, next.y, k))}`);
    drawn -= take;
  }

  const labelX = side === 'right' ? p3.x + fontSize * 0.35 : p3.x - fontSize * 0.35;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {lineT > 0.002 && (
        <path
          d={path.join(' ')}
          fill="none"
          stroke={ink}
          strokeWidth={1.75}
          strokeLinecap="butt"
          strokeLinejoin="miter"
        />
      )}

      {dotT > 0 && (
        <g opacity={dotT}>
          <circle
            cx={p1.x}
            cy={p1.y}
            r={7.5 * dotT}
            fill={theme.bg}
            stroke={ink}
            strokeWidth={1.75}
          />
          <circle cx={p1.x} cy={p1.y} r={3.2 * dotT} fill={ink} />
        </g>
      )}

      {labelT > 0 && (
        <g opacity={labelT} transform={`translate(${(1 - labelT) * dir * 12}, 0)`}>
          <text
            x={px(labelX)}
            y={px(p3.y - 10)}
            textAnchor={side === 'right' ? 'start' : 'end'}
            fontFamily={theme.fontBody}
            fontSize={fontSize}
            fontWeight={600}
            fill={ink}
          >
            {label}
          </text>
        </g>
      )}
    </svg>
  );
};
