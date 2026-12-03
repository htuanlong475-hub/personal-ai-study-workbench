import React from 'react';
import { clamp, px } from '../lib/anim';
import { useStageTheme } from '../stage/ThemeTokenContext';

/**
 * 时间线（去盒化细线风格，自适应 StageThemeContext）：
 * 一条细横轴，事件节点上下交替排布，时间码等宽 + 简短说明。
 */
export type TimelineEvent = {
  /** 0–1 在轴上的位置 */
  at: number;
  /** 时间码，如 "2019" */
  time: string;
  label: string;
  color?: string;
  /** 放在轴上方还是下方，不填则自动交替 */
  side?: 'up' | 'down';
};

export type TimelineProps = {
  progress: number;
  events: TimelineEvent[];
  width?: number;
  height?: number;
  labelSize?: number;
};

export const Timeline: React.FC<TimelineProps> = ({
  progress,
  events,
  width = 640,
  height = 360,
  labelSize = 17,
}) => {
  const theme = useStageTheme();
  const p = clamp(progress);
  const axisT = clamp(p / 0.4);
  const padX = width * 0.1;
  const axisY = height * 0.52;
  const usable = width - padX * 2;
  const R = 6.5;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* 细轴线 */}
      {axisT > 0.002 && (
        <line
          x1={px(padX)}
          y1={axisY}
          x2={px(padX + usable * axisT)}
          y2={axisY}
          stroke={theme.ink}
          strokeOpacity={0.55}
          strokeWidth={1.75}
          strokeLinecap="butt"
        />
      )}

      {events.map((e, i) => {
        const t = clamp((p - 0.25 - i * 0.1) / 0.18);
        if (t <= 0) return null;
        const x = padX + usable * e.at;
        const up = e.side ? e.side === 'up' : i % 2 === 0;
        const color = e.color ?? theme.accent;
        const stem = 34;
        const ty = up ? axisY - stem : axisY + stem;

        return (
          <g key={`${e.time}-${i}`} opacity={t}>
            {/* 竖向细支线 */}
            <line
              x1={px(x)}
              y1={axisY}
              x2={px(x)}
              y2={up ? axisY - stem * t : axisY + stem * t}
              stroke={theme.ink}
              strokeOpacity={0.35}
              strokeWidth={1.25}
            />
            {/* 细环节点 */}
            <circle
              cx={x}
              cy={axisY}
              r={R * t}
              fill={theme.bg}
              stroke={color}
              strokeWidth={2}
            />
            <circle cx={x} cy={axisY} r={R * 0.4 * t} fill={color} />

            {/* 时间码 + 说明 */}
            <text
              x={x}
              y={up ? ty - 30 : ty + 18}
              textAnchor="middle"
              fontFamily={theme.fontMono}
              fontSize={labelSize * 0.92}
              fontWeight={700}
              fill={color}
            >
              {e.time}
            </text>
            <text
              x={x}
              y={up ? ty - 8 : ty + 40}
              textAnchor="middle"
              fontFamily={theme.fontBody}
              fontSize={labelSize}
              fontWeight={600}
              fill={theme.ink}
            >
              {e.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
