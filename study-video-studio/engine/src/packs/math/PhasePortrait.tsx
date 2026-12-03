import React from 'react';
import { clamp, lerp, px } from '../../lib/anim';
import { MATH_C, MATH_FONT } from './theme';

export interface FixedPointSpec {
  x: number;
  y: number;
  kind: 'stable' | 'unstable' | 'saddle';
  label?: string;
}

export interface PhaseTrajectory {
  id: string;
  points: Array<[number, number]>;
  color: string;
  progress?: number;
  label?: string;
  dashed?: boolean;
}

export interface PhasePortraitProps {
  width?: number;
  height?: number;
  title?: string;
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel?: string;
  yLabel?: string;
  /** 2D 动力学向量场函数 (x, y) => [dx, dy] */
  fieldFn?: (x: number, y: number) => [number, number];
  fieldDensity?: number;
  /** 可选绘制等值参考线 x + y = target（非常适合双系统状态空间！） */
  sumLines?: Array<{ sum: number; label: string; color: string }>;
  fixedPoints?: FixedPointSpec[];
  trajectories: PhaseTrajectory[];
}

/**
 * 3b1b 无边框非线性动力学与状态空间相平面（Phase Portrait）：
 * - 直接悬浮在暗黑虚空上（零外框圆角卡片），边缘通过径向遮罩柔化流场
 * - 向量场流箭头 + 固定点（稳定吸引子/不稳定/鞍点）+ 发光状态轨迹与彗尾粒子
 */
export const PhasePortrait: React.FC<PhasePortraitProps> = ({
  width = 820,
  height = 540,
  title,
  xDomain,
  yDomain,
  xLabel = 'x',
  yLabel = 'y',
  fieldFn,
  fieldDensity = 12,
  sumLines = [],
  fixedPoints = [],
  trajectories,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const pad = { left: 72, right: 36, top: title ? 50 : 28, bottom: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const [xMin, xMax] = xDomain;
  const [yMin, yMax] = yDomain;

  const mapX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

  const arrows: Array<{ x1: number; y1: number; x2: number; y2: number; alpha: number }> = [];
  if (fieldFn) {
    const nx = fieldDensity;
    const ny = Math.max(7, Math.round((fieldDensity * plotH) / plotW));
    const cellLen = Math.min(plotW / nx, plotH / ny) * 0.56;
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        const gx = lerp(xMin, xMax, (ix + 0.5) / nx);
        const gy = lerp(yMin, yMax, (iy + 0.5) / ny);
        const [dx, dy] = fieldFn(gx, gy);
        const sx = (dx / (xMax - xMin)) * plotW;
        const sy = -(dy / (yMax - yMin)) * plotH;
        const mag = Math.hypot(sx, sy);
        if (mag < 1e-4) continue;
        const ux = sx / mag;
        const uy = sy / mag;
        const len = cellLen * clamp(0.4 + Math.tanh(mag / 220) * 0.6, 0.35, 1.0);
        const cx = mapX(gx);
        const cy = mapY(gy);
        arrows.push({
          x1: cx - ux * len * 0.45,
          y1: cy - uy * len * 0.45,
          x2: cx + ux * len * 0.55,
          y2: cy + uy * len * 0.55,
          alpha: clamp(0.18 + Math.tanh(mag / 180) * 0.35, 0.16, 0.52),
        });
      }
    }
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}
    >
      <defs>
        <clipPath id={`pclip-${uid}`}>
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
        </clipPath>
        <radialGradient id={`pfade-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="white" stopOpacity={1} />
          <stop offset="72%" stopColor="white" stopOpacity={0.78} />
          <stop offset="100%" stopColor="white" stopOpacity={0} />
        </radialGradient>
        <mask id={`pmask-${uid}`}>
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill={`url(#pfade-${uid})`} />
        </mask>
        <filter id={`pglow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {title ? (
        <text x={pad.left} y={32} fill={MATH_C.text} fontFamily={MATH_FONT.cn} fontSize={19} fontWeight={700}>
          {title}
        </text>
      ) : null}

      <g clipPath={`url(#pclip-${uid})`}>
        {/* 零轴与向量场流箭头（边缘自然消融） */}
        <g mask={`url(#pmask-${uid})`}>
          {xMin <= 0 && xMax >= 0 ? (
            <line x1={px(mapX(0))} y1={pad.top} x2={px(mapX(0))} y2={pad.top + plotH} stroke={MATH_C.axis} strokeWidth={1.4} />
          ) : null}
          {yMin <= 0 && yMax >= 0 ? (
            <line x1={pad.left} y1={px(mapY(0))} x2={pad.left + plotW} y2={px(mapY(0))} stroke={MATH_C.axis} strokeWidth={1.4} />
          ) : null}

          {arrows.map((a, i) => {
            const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
            const hl = 6;
            return (
              <g key={i} opacity={Number(px(a.alpha))}>
                <line x1={px(a.x1)} y1={px(a.y1)} x2={px(a.x2)} y2={px(a.y2)} stroke={MATH_C.violet} strokeWidth={1.6} strokeLinecap="round" />
                <polygon
                  points={`${px(a.x2)},${px(a.y2)} ${px(a.x2 - hl * Math.cos(ang - 0.5))},${px(a.y2 - hl * Math.sin(ang - 0.5))} ${px(a.x2 - hl * Math.cos(ang + 0.5))},${px(a.y2 - hl * Math.sin(ang + 0.5))}`}
                  fill={MATH_C.violet}
                />
              </g>
            );
          })}
        </g>

        {/* 等和目标线 x + y = c */}
        {sumLines.map((sl, i) => {
          const x1 = xMin;
          const y1 = sl.sum - x1;
          const x2 = xMax;
          const y2 = sl.sum - x2;
          const lx = clamp(xMin + (xMax - xMin) * 0.56, xMin + 4, xMax - 8);
          const ly = clamp(sl.sum - lx, yMin + 6, yMax - 6);
          return (
            <g key={`sl-${i}`}>
              <line
                x1={px(mapX(x1))}
                y1={px(mapY(y1))}
                x2={px(mapX(x2))}
                y2={px(mapY(y2))}
                stroke={sl.color}
                strokeWidth={2}
                strokeDasharray="8 6"
                opacity={0.62}
              />
              <text
                x={px(mapX(lx))}
                y={px(mapY(ly) - 10)}
                textAnchor="middle"
                fill={sl.color}
                stroke={MATH_C.bg}
                strokeWidth={5}
                paintOrder="stroke"
                fontFamily={MATH_FONT.mono}
                fontSize={13.5}
                fontWeight={700}
              >
                {sl.label}
              </text>
            </g>
          );
        })}

        {/* 固定点 */}
        {fixedPoints.map((fp, i) => {
          const fx = mapX(fp.x);
          const fy = mapY(fp.y);
          const nearRight = fx > pad.left + plotW - 140;
          const col = fp.kind === 'stable' ? MATH_C.emerald : fp.kind === 'saddle' ? MATH_C.amber : MATH_C.coral;
          return (
            <g key={`fp-${i}`}>
              <circle
                cx={px(fx)}
                cy={px(fy)}
                r={7}
                fill={fp.kind === 'stable' ? col : MATH_C.bg}
                stroke={col}
                strokeWidth={2.6}
              />
              {fp.label ? (
                <text
                  x={px(nearRight ? fx - 12 : fx + 12)}
                  y={px(fy - 12)}
                  textAnchor={nearRight ? 'end' : 'start'}
                  fill={col}
                  stroke={MATH_C.bg}
                  strokeWidth={5}
                  paintOrder="stroke"
                  fontFamily={MATH_FONT.cn}
                  fontSize={14.5}
                  fontWeight={700}
                >
                  {fp.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* 动态状态轨迹 */}
        {trajectories.map((tr) => {
          const p = clamp(tr.progress ?? 1, 0, 1);
          if (p <= 0.01 || tr.points.length < 2) return null;
          const exactIdx = p * (tr.points.length - 1);
          const whole = Math.floor(exactIdx);
          const frac = exactIdx - whole;
          const sub = tr.points.slice(0, whole + 1);
          if (whole < tr.points.length - 1 && frac > 0.001) {
            sub.push([
              lerp(tr.points[whole][0], tr.points[whole + 1][0], frac),
              lerp(tr.points[whole][1], tr.points[whole + 1][1], frac),
            ]);
          }
          const d = sub.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${px(mapX(x))} ${px(mapY(y))}`).join(' ');
          const head = sub[sub.length - 1];
          return (
            <g key={tr.id}>
              <path
                d={d}
                fill="none"
                stroke={tr.color}
                strokeWidth={3.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={tr.dashed ? '8 6' : undefined}
                filter={`url(#pglow-${uid})`}
              />
              <circle cx={px(mapX(head[0]))} cy={px(mapY(head[1]))} r={11} fill={tr.color} fillOpacity={0.28} />
              <circle cx={px(mapX(head[0]))} cy={px(mapY(head[1]))} r={5.5} fill={MATH_C.white} stroke={tr.color} strokeWidth={2.5} />
            </g>
          );
        })}
      </g>

      {/* 无外框坐标轴标签 */}
      <text x={pad.left + plotW / 2} y={height - 14} textAnchor="middle" fill={MATH_C.cyan} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={700}>
        {xLabel}
      </text>
      <text x={22} y={pad.top + plotH / 2} textAnchor="middle" fill={MATH_C.amber} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={700} transform={`rotate(-90 22 ${pad.top + plotH / 2})`}>
        {yLabel}
      </text>
    </svg>
  );
};
