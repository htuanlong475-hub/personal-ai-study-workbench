import React from 'react';
import { clamp, lerp, px } from '../lib/anim';
import { useStageTheme } from '../stage/ThemeTokenContext';

/**
 * 通路图（去盒化细线风格，自适应 StageThemeContext）：
 * 45° + 水平/垂直折线 + 细环站点 + 单一信号点沿路推进。
 */
export type Station = { x: number; y: number; label: string; color?: string };

export type PathwayMapProps = {
  progress: number;
  stations: Station[];
  width?: number;
  height?: number;
  lineColor?: string;
  labelSize?: number;
};

type Pt = { x: number; y: number };

const routeBetween = (a: Pt, b: Pt): Pt[] => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  if (ady < 1 || adx < 1) return [a, b];

  const slopeHoriz = Math.min(adx, ady);
  const flat = adx - slopeHoriz;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const halfFlat = flat / 2;

  return [
    a,
    { x: a.x + sx * halfFlat, y: a.y },
    { x: a.x + sx * (halfFlat + slopeHoriz), y: a.y + sy * ady },
    b,
  ];
};

const buildRoute = (stations: Station[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const seg = routeBetween(stations[i], stations[i + 1]);
    out.push(...(i === 0 ? seg : seg.slice(1)));
  }
  return out;
};

const polylineLength = (pts: Pt[]): number => {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return total;
};

const pointAt = (pts: Pt[], t: number): Pt => {
  if (pts.length === 0) return { x: 0, y: 0 };
  const total = polylineLength(pts);
  let target = total * clamp(t);
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (target <= len) {
      const k = len === 0 ? 0 : target / len;
      return {
        x: lerp(pts[i - 1].x, pts[i].x, k),
        y: lerp(pts[i - 1].y, pts[i].y, k),
      };
    }
    target -= len;
  }
  return pts[pts.length - 1];
};

const partialPath = (pts: Pt[], t: number): string => {
  if (pts.length === 0) return '';
  const total = polylineLength(pts);
  let target = total * clamp(t);
  const drawn: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (target >= len) {
      drawn.push(pts[i]);
      target -= len;
    } else {
      const k = len === 0 ? 0 : target / len;
      drawn.push({
        x: lerp(pts[i - 1].x, pts[i].x, k),
        y: lerp(pts[i - 1].y, pts[i].y, k),
      });
      break;
    }
  }
  return drawn.map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x)} ${px(p.y)}`).join(' ');
};

export const PathwayMap: React.FC<PathwayMapProps> = ({
  progress,
  stations,
  width = 640,
  height = 540,
  lineColor,
  labelSize = 20,
}) => {
  const theme = useStageTheme();
  const resolvedLine = lineColor ?? theme.accent;
  const p = clamp(progress);
  const route = buildRoute(stations);
  const lineT = clamp(p / 0.42);
  const trainT = clamp((p - 0.78) / 0.22);
  const train = pointAt(route, trainT);
  const stationR = Math.max(8, Math.min(width, height) * 0.022);
  const routeD = partialPath(route, lineT);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* 线路本体：克制细线 + 背景衬托 */}
      {lineT > 0.002 && routeD && (
        <>
          <path
            d={routeD}
            fill="none"
            stroke={theme.bg}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={routeD}
            fill="none"
            stroke={resolvedLine}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* 信号点：沿路推进 */}
      {trainT > 0 && trainT < 1 && route.length > 0 && (
        <circle
          cx={px(train.x)}
          cy={px(train.y)}
          r={stationR * 0.75}
          fill={theme.accent2}
          stroke={theme.bg}
          strokeWidth={1.75}
        />
      )}

      {/* 站点 */}
      {stations.map((s, i) => {
        const appear = clamp((p - 0.35 - i * 0.08) / 0.14);
        if (appear <= 0) return null;
        const color = s.color ?? theme.ink;
        return (
          <g key={`${s.label}-${i}`} opacity={appear}>
            <circle
              cx={s.x}
              cy={s.y}
              r={stationR * appear}
              fill={theme.bg}
              stroke={color}
              strokeWidth={2}
            />
            <circle cx={s.x} cy={s.y} r={stationR * 0.36 * appear} fill={color} />
            <text
              x={s.x}
              y={s.y + stationR + labelSize * 1.15}
              textAnchor="middle"
              fontFamily={theme.fontBody}
              fontSize={labelSize}
              fontWeight={600}
              fill={theme.ink}
            >
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
