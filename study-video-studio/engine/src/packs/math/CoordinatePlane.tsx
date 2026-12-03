import React from 'react';
import { clamp, lerp, px } from '../../lib/anim';
import { MATH_C, MATH_FONT } from './theme';

export interface PhaseBand {
  from: number;
  to: number;
  label: string;
  color: string;
  opacity?: number;
}

export interface PlotCurve {
  id: string;
  points: Array<[number, number]>;
  color: string;
  strokeWidth?: number;
  dashed?: boolean;
  progress?: number;
  label?: string;
  showEndDot?: boolean;
  glow?: boolean;
  opacity?: number;
}

export interface PlotAnnotation {
  x: number;
  y: number;
  text: string;
  color?: string;
  dx?: number;
  dy?: number;
  progress?: number;
}

export interface PlotVector {
  from?: [number, number];
  to: [number, number];
  color: string;
  label?: string;
  progress?: number;
}

export interface CoordinateValueTracker {
  x: number;
  label?: string;
  showTangent?: boolean;
  curveIndex?: number;
}

export interface CoordinatePlaneProps {
  width?: number;
  height?: number;
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel?: string;
  yLabel?: string;
  xTicks?: number[];
  yTicks?: number[];
  bands?: PhaseBand[];
  curves?: PlotCurve[];
  vectors?: PlotVector[];
  annotations?: PlotAnnotation[];
  /** 可选 2x2 线性变换矩阵 [[a,b],[c,d]]，按 transformProgress 平滑扭曲背景坐标网格（3b1b 线代招牌） */
  transformMatrix?: [[number, number], [number, number]];
  transformProgress?: number;
  /** 可选非线性坐标网格弯曲强度（Manim prepare_for_nonlinear_transform 风格） */
  warpStrength?: number;
  /** 非线性弯曲动画进度 0..1 */
  warpProgress?: number;
  /** 可选 3b1b ValueTracker：在指定曲线上绘制发光琥珀追踪点、实时切线箭头与斜率读数 */
  valueTracker?: CoordinateValueTracker;
  title?: string;
}

function evalPolylineY(points: Array<[number, number]>, targetX: number): number {
  if (points.length === 0) return 0;
  if (points.length === 1) return points[0][1];
  if (targetX <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (targetX >= last[0]) return last[1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if ((targetX >= x0 && targetX <= x1) || (targetX <= x0 && targetX >= x1)) {
      const span = x1 - x0;
      if (Math.abs(span) < 1e-9) return y0;
      return lerp(y0, y1, (targetX - x0) / span);
    }
  }
  return last[1];
}

/**
 * 3Blue1Brown 无边框动态坐标系：
 * - 彻底剥离外层圆角卡片框线，网格通过径向 <mask> 自然消融进暗黑虚空
 * - 支持非线性网格弯曲（warpStrength/warpProgress）、2x2 线性变换网格、ValueTracker 发光追踪点+实时切线向量与斜率读数
 * - 标注采用暗黑描边光晕（paintOrder="stroke"）直浮画布，零气泡矩形框
 */
export const CoordinatePlane: React.FC<CoordinatePlaneProps> = ({
  width = 960,
  height = 560,
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  xTicks,
  yTicks,
  bands = [],
  curves = [],
  vectors = [],
  annotations = [],
  transformMatrix,
  transformProgress = 0,
  warpStrength = 0,
  warpProgress = 0,
  valueTracker,
  title,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const hasLegend = curves.some((c) => c.label);
  const pad = { left: 74, right: 38, top: title ? (hasLegend ? 78 : 54) : hasLegend ? 48 : 30, bottom: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const [xMin, xMax] = xDomain;
  const [yMin, yMax] = yDomain;

  const mapX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

  const autoTicks = (min: number, max: number, count = 5) => {
    const out: number[] = [];
    for (let i = 0; i <= count; i++) out.push(Number((min + ((max - min) * i) / count).toFixed(2)));
    return out;
  };
  const xs = xTicks ?? autoTicks(xMin, xMax, 5);
  const ys = yTicks ?? autoTicks(yMin, yMax, 4);

  const zeroX = xMin <= 0 && xMax >= 0 ? mapX(0) : pad.left;
  const zeroY = yMin <= 0 && yMax >= 0 ? mapY(0) : pad.top + plotH;

  const tp = clamp(transformProgress, 0, 1);
  const wp = clamp(warpProgress, 0, 1);
  const effectiveWarp = warpStrength * wp;
  const hasDynamicGrid = Boolean((transformMatrix && tp > 0.001) || Math.abs(effectiveWarp) > 0.001);

  const xMid = (xMin + xMax) / 2;
  const yMid = (yMin + yMax) / 2;
  const halfX = Math.max(1e-6, (xMax - xMin) / 2);
  const halfY = Math.max(1e-6, (yMax - yMin) / 2);

  const applyTransform = (x: number, y: number): [number, number] => {
    let tx = x;
    let ty = y;
    if (transformMatrix && tp > 0.001) {
      const [[a, b], [c, d]] = transformMatrix;
      const m00 = lerp(1, a, tp);
      const m01 = lerp(0, b, tp);
      const m10 = lerp(0, c, tp);
      const m11 = lerp(1, d, tp);
      const lx = m00 * tx + m01 * ty;
      const ly = m10 * tx + m11 * ty;
      tx = lx;
      ty = ly;
    }
    if (Math.abs(effectiveWarp) > 0.001) {
      const nx = ((tx - xMid) / halfX) * Math.PI;
      const ny = ((ty - yMid) / halfY) * Math.PI;
      tx += effectiveWarp * halfX * 0.16 * Math.sin(ny);
      ty += effectiveWarp * halfY * 0.16 * Math.sin(nx);
    }
    return [tx, ty];
  };

  // ValueTracker 几何计算
  const trackerGeometry = React.useMemo(() => {
    if (!valueTracker) return null;
    const curve = curves[valueTracker.curveIndex ?? 0];
    if (!curve || curve.points.length < 2) return null;
    const minCx = Math.min(curve.points[0][0], curve.points[curve.points.length - 1][0]);
    const maxCx = Math.max(curve.points[0][0], curve.points[curve.points.length - 1][0]);
    const tx = clamp(valueTracker.x, minCx, maxCx);
    const ty = evalPolylineY(curve.points, tx);
    const delta = Math.max((maxCx - minCx) * 0.015, 1e-4);
    const xL = clamp(tx - delta, minCx, maxCx);
    const xR = clamp(tx + delta, minCx, maxCx);
    const yL = evalPolylineY(curve.points, xL);
    const yR = evalPolylineY(curve.points, xR);
    const slope = Math.abs(xR - xL) > 1e-7 ? (yR - yL) / (xR - xL) : 0;

    const sx = mapX(tx);
    const sy = mapY(ty);
    const dxPx = ((xR - xL) / (xMax - xMin)) * plotW;
    const dyPx = -((yR - yL) / (yMax - yMin)) * plotH;
    const lenPx = Math.hypot(dxPx, dyPx) || 1;
    const ux = dxPx / lenPx;
    const uy = dyPx / lenPx;

    return { tx, ty, slope, sx, sy, ux, uy };
  }, [valueTracker, curves, xMin, xMax, yMin, yMax, plotW, plotH]);

  const gridSubdivs = Math.abs(effectiveWarp) > 0.001 ? 36 : 2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}
    >
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
        </clipPath>
        <radialGradient id={`grid-fade-${uid}`} cx="50%" cy="50%" r="55%" fx="50%" fy="50%">
          <stop offset="0%" stopColor="white" stopOpacity={1} />
          <stop offset="65%" stopColor="white" stopOpacity={0.78} />
          <stop offset="100%" stopColor="white" stopOpacity={0} />
        </radialGradient>
        <mask id={`grid-mask-${uid}`}>
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill={`url(#grid-fade-${uid})`} />
        </mask>
        <filter id={`glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {title ? (
        <text
          x={pad.left}
          y={32}
          fill={MATH_C.text}
          fontFamily={MATH_FONT.cn}
          fontSize={19}
          fontWeight={700}
        >
          {title}
        </text>
      ) : null}

      {/* 阶段阴影带 + 径向淡出坐标网格 */}
      <g clipPath={`url(#clip-${uid})`}>
        {bands.map((b, i) => {
          const x1 = mapX(b.from);
          const x2 = mapX(b.to);
          return (
            <g key={i}>
              <rect
                x={px(Math.min(x1, x2))}
                y={pad.top}
                width={px(Math.abs(x2 - x1))}
                height={plotH}
                fill={b.color}
                fillOpacity={b.opacity ?? 0.12}
              />
              <text
                x={px((x1 + x2) / 2)}
                y={pad.top + 20}
                textAnchor="middle"
                fill={b.color}
                fontFamily={MATH_FONT.cn}
                fontSize={13.5}
                fontWeight={700}
                opacity={0.92}
                stroke={MATH_C.bg}
                strokeWidth={4}
                paintOrder="stroke"
              >
                {b.label}
              </text>
            </g>
          );
        })}

        {/* 边缘自然消融网格与零轴 */}
        <g mask={`url(#grid-mask-${uid})`}>
          {xs.map((vx, i) => (
            <line
              key={`gx-${i}`}
              x1={px(mapX(vx))}
              y1={pad.top}
              x2={px(mapX(vx))}
              y2={pad.top + plotH}
              stroke={MATH_C.gridMinor}
              strokeWidth={1}
            />
          ))}
          {ys.map((vy, i) => (
            <line
              key={`gy-${i}`}
              x1={pad.left}
              y1={px(mapY(vy))}
              x2={pad.left + plotW}
              y2={px(mapY(vy))}
              stroke={MATH_C.gridMinor}
              strokeWidth={1}
            />
          ))}

          {/* 3b1b 线性 / 非线性变形动态网格 */}
          {hasDynamicGrid ? (
            <g stroke={MATH_C.cyan} strokeOpacity={0.36} strokeWidth={1.3} fill="none">
              {Array.from({ length: 11 }, (_, idx) => {
                const vx = lerp(xMin, xMax, idx / 10);
                const pts: string[] = [];
                for (let s = 0; s <= gridSubdivs; s++) {
                  const vy = lerp(yMin, yMax, s / gridSubdivs);
                  const [wx, wy] = applyTransform(vx, vy);
                  pts.push(`${s === 0 ? 'M' : 'L'} ${px(mapX(wx))} ${px(mapY(wy))}`);
                }
                return <path key={`tv-${idx}`} d={pts.join(' ')} />;
              })}
              {Array.from({ length: 9 }, (_, idx) => {
                const vy = lerp(yMin, yMax, idx / 8);
                const pts: string[] = [];
                for (let s = 0; s <= gridSubdivs; s++) {
                  const vx = lerp(xMin, xMax, s / gridSubdivs);
                  const [wx, wy] = applyTransform(vx, vy);
                  pts.push(`${s === 0 ? 'M' : 'L'} ${px(mapX(wx))} ${px(mapY(wy))}`);
                }
                return <path key={`th-${idx}`} d={pts.join(' ')} />;
              })}
            </g>
          ) : null}

          {/* 零轴线 */}
          <line
            x1={pad.left}
            y1={px(zeroY)}
            x2={pad.left + plotW}
            y2={px(zeroY)}
            stroke={MATH_C.axis}
            strokeWidth={1.5}
          />
          <line
            x1={px(zeroX)}
            y1={pad.top}
            x2={px(zeroX)}
            y2={pad.top + plotH}
            stroke={MATH_C.axis}
            strokeWidth={1.5}
          />
        </g>

        {/* 动态函数/轨迹曲线 */}
        {curves.map((c) => {
          const p = clamp(c.progress ?? 1, 0, 1);
          const op = clamp(c.opacity ?? 1, 0, 1);
          if (p <= 0.005 || op <= 0.01 || c.points.length < 2) return null;
          const exactIdx = p * (c.points.length - 1);
          const whole = Math.floor(exactIdx);
          const frac = exactIdx - whole;
          const sliced = c.points.slice(0, whole + 1);
          if (whole < c.points.length - 1 && frac > 0.001) {
            const p0 = c.points[whole];
            const p1 = c.points[whole + 1];
            sliced.push([lerp(p0[0], p1[0], frac), lerp(p0[1], p1[1], frac)]);
          }
          const d = sliced
            .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${px(mapX(x))} ${px(mapY(y))}`)
            .join(' ');
          const last = sliced[sliced.length - 1];
          return (
            <g key={c.id} opacity={op}>
              <path
                d={d}
                fill="none"
                stroke={c.color}
                strokeWidth={c.strokeWidth ?? 3.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={c.dashed ? '9 7' : undefined}
                filter={c.glow ? `url(#glow-${uid})` : undefined}
              />
              {c.showEndDot !== false ? (
                <g>
                  <circle cx={px(mapX(last[0]))} cy={px(mapY(last[1]))} r={8.5} fill={c.color} fillOpacity={0.25} />
                  <circle cx={px(mapX(last[0]))} cy={px(mapY(last[1]))} r={4.5} fill={c.color} stroke={MATH_C.bg} strokeWidth={1.5} />
                </g>
              ) : null}
            </g>
          );
        })}

        {/* 矢量箭头 */}
        {vectors.map((v, i) => {
          const vp = clamp(v.progress ?? 1, 0, 1);
          if (vp <= 0.01) return null;
          const [fx, fy] = v.from ?? [0, 0];
          const tx = lerp(fx, v.to[0], vp);
          const ty = lerp(fy, v.to[1], vp);
          const x1 = mapX(fx);
          const y1 = mapY(fy);
          const x2 = mapX(tx);
          const y2 = mapY(ty);
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const head = 13;
          const ax1 = x2 - head * Math.cos(ang - 0.36);
          const ay1 = y2 - head * Math.sin(ang - 0.36);
          const ax2 = x2 - head * Math.cos(ang + 0.36);
          const ay2 = y2 - head * Math.sin(ang + 0.36);
          return (
            <g key={i}>
              <line x1={px(x1)} y1={px(y1)} x2={px(x2)} y2={px(y2)} stroke={v.color} strokeWidth={3.6} strokeLinecap="round" />
              <polygon points={`${px(x2)},${px(y2)} ${px(ax1)},${px(ay1)} ${px(ax2)},${px(ay2)}`} fill={v.color} />
              {v.label && vp > 0.65 ? (
                <text
                  x={px(x2 + 12 * Math.cos(ang))}
                  y={px(y2 + 12 * Math.sin(ang) - 6)}
                  fill={v.color}
                  stroke={MATH_C.bg}
                  strokeWidth={5}
                  paintOrder="stroke"
                  fontFamily={MATH_FONT.mono}
                  fontSize={16}
                  fontWeight={700}
                >
                  {v.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* 3b1b ValueTracker 发光追踪点 + 实时切线箭头 */}
        {trackerGeometry ? (
          <g>
            {/* 虚线投影引导脚 */}
            <line
              x1={px(trackerGeometry.sx)}
              y1={px(trackerGeometry.sy)}
              x2={px(trackerGeometry.sx)}
              y2={px(zeroY)}
              stroke={MATH_C.amber}
              strokeOpacity={0.3}
              strokeWidth={1.3}
              strokeDasharray="4 4"
            />
            {valueTracker?.showTangent !== false ? (
              (() => {
                const halfLen = 42;
                const x1 = trackerGeometry.sx - trackerGeometry.ux * halfLen * 0.45;
                const y1 = trackerGeometry.sy - trackerGeometry.uy * halfLen * 0.45;
                const x2 = trackerGeometry.sx + trackerGeometry.ux * halfLen;
                const y2 = trackerGeometry.sy + trackerGeometry.uy * halfLen;
                const ang = Math.atan2(y2 - y1, x2 - x1);
                const head = 10;
                return (
                  <g>
                    <line
                      x1={px(x1)}
                      y1={px(y1)}
                      x2={px(x2)}
                      y2={px(y2)}
                      stroke={MATH_C.amber}
                      strokeWidth={2.6}
                      strokeLinecap="round"
                    />
                    <polygon
                      points={`${px(x2)},${px(y2)} ${px(x2 - head * Math.cos(ang - 0.42))},${px(y2 - head * Math.sin(ang - 0.42))} ${px(x2 - head * Math.cos(ang + 0.42))},${px(y2 - head * Math.sin(ang + 0.42))}`}
                      fill={MATH_C.amber}
                    />
                  </g>
                );
              })()
            ) : null}
            <circle cx={px(trackerGeometry.sx)} cy={px(trackerGeometry.sy)} r={14} fill={MATH_C.amber} fillOpacity={0.22} />
            <circle cx={px(trackerGeometry.sx)} cy={px(trackerGeometry.sy)} r={7} fill={MATH_C.amber} fillOpacity={0.45} />
            <circle cx={px(trackerGeometry.sx)} cy={px(trackerGeometry.sy)} r={4.5} fill={MATH_C.amber} stroke={MATH_C.bg} strokeWidth={1.6} />
          </g>
        ) : null}
      </g>

      {/* ValueTracker 悬浮斜率/数值读数（无气泡盒子，暗底描边光晕） */}
      {trackerGeometry ? (
        (() => {
          const textStr =
            valueTracker?.showTangent !== false
              ? `${valueTracker?.label ? `${valueTracker.label} · ` : ''}dy/dx = ${trackerGeometry.slope >= 0 ? '+' : ''}${trackerGeometry.slope.toFixed(2)}`
              : `${valueTracker?.label ? `${valueTracker.label} · ` : ''}(${trackerGeometry.tx.toFixed(1)}, ${trackerGeometry.ty.toFixed(1)})`;
          const nearRight = trackerGeometry.sx > pad.left + plotW - 190;
          const nearTop = trackerGeometry.sy < pad.top + 44;
          const lx = clamp(
            nearRight ? trackerGeometry.sx - 16 : trackerGeometry.sx + 16,
            pad.left + 12,
            width - pad.right - 12,
          );
          const ly = clamp(
            nearTop ? trackerGeometry.sy + 26 : trackerGeometry.sy - 18,
            pad.top + 22,
            pad.top + plotH - 12,
          );
          return (
            <text
              x={px(lx)}
              y={px(ly)}
              textAnchor={nearRight ? 'end' : 'start'}
              fill={MATH_C.amber}
              stroke={MATH_C.bg}
              strokeWidth={6}
              paintOrder="stroke"
              fontFamily={MATH_FONT.mono}
              fontSize={14.5}
              fontWeight={700}
            >
              {textStr}
            </text>
          );
        })()
      ) : null}

      {/* 刻度与轴标签 */}
      {xs.map((vx, i) => (
        <text
          key={`tx-${i}`}
          x={px(mapX(vx))}
          y={pad.top + plotH + 22}
          textAnchor="middle"
          fill={MATH_C.muted}
          fontFamily={MATH_FONT.mono}
          fontSize={13.5}
        >
          {vx}
        </text>
      ))}
      {ys.map((vy, i) => (
        <text
          key={`ty-${i}`}
          x={pad.left - 12}
          y={px(mapY(vy) + 4.5)}
          textAnchor="end"
          fill={MATH_C.muted}
          fontFamily={MATH_FONT.mono}
          fontSize={13.5}
        >
          {vy}
        </text>
      ))}

      {xLabel ? (
        <text
          x={pad.left + plotW / 2}
          y={height - 14}
          textAnchor="middle"
          fill={MATH_C.muted}
          fontFamily={MATH_FONT.cn}
          fontSize={15}
          fontWeight={600}
        >
          {xLabel}
        </text>
      ) : null}
      {yLabel ? (
        <text
          x={20}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          fill={MATH_C.muted}
          fontFamily={MATH_FONT.cn}
          fontSize={15}
          fontWeight={600}
          transform={`rotate(-90 20 ${pad.top + plotH / 2})`}
        >
          {yLabel}
        </text>
      ) : null}

      {/* 图例行 */}
      {hasLegend ? (
        <g>
          {(() => {
            const labeled = curves.filter((c) => c.label && (c.opacity ?? 1) > 0.05 && (c.progress ?? 1) > 0.05);
            const estTextW = (s: string) =>
              Array.from(s).reduce((acc, ch) => acc + (ch.charCodeAt(0) > 255 ? 15.2 : 8.6), 0);
            const legY = title ? 58 : 26;
            let cursorX = pad.left;
            return labeled.map((c) => {
              const x0 = cursorX;
              const itemW = estTextW(c.label || '') + 52;
              cursorX += itemW;
              return (
                <g key={`leg-${c.id}`} transform={`translate(${px(x0)}, ${legY})`}>
                  <line
                    x1={0}
                    y1={0}
                    x2={22}
                    y2={0}
                    stroke={c.color}
                    strokeWidth={3.4}
                    strokeDasharray={c.dashed ? '6 4' : undefined}
                  />
                  <text
                    x={28}
                    y={5}
                    fill={MATH_C.text}
                    fontFamily={MATH_FONT.cn}
                    fontSize={14.5}
                    fontWeight={600}
                  >
                    {c.label}
                  </text>
                </g>
              );
            });
          })()}
        </g>
      ) : null}

      {/* 无边框 3b1b 描边光晕高光点标注 */}
      {annotations.map((a, i) => {
        const ap = clamp(a.progress ?? 1, 0, 1);
        if (ap <= 0.02) return null;
        const ax = mapX(a.x);
        const ay = mapY(a.y);
        const col = a.color ?? MATH_C.amber;
        const estW = Math.max(82, Array.from(a.text).reduce((s, ch) => s + (ch.charCodeAt(0) > 255 ? 15.5 : 9), 0));
        const tx = clamp(ax + (a.dx ?? 24), pad.left + 12, width - pad.right - 12);
        const ty = clamp(ay + (a.dy ?? -32), pad.top + 24, pad.top + plotH - 16);
        const anchorRight = tx < ax - 24;
        const textAnchor = anchorRight ? 'end' : tx > ax + 24 ? 'start' : 'middle';
        const clampedTx =
          textAnchor === 'end'
            ? clamp(tx, pad.left + estW + 8, width - pad.right - 8)
            : textAnchor === 'start'
              ? clamp(tx, pad.left + 8, width - pad.right - estW - 8)
              : clamp(tx, pad.left + estW / 2 + 8, width - pad.right - estW / 2 - 8);
        return (
          <g key={`ann-${i}`} opacity={ap}>
            <circle cx={px(ax)} cy={px(ay)} r={9} fill={col} fillOpacity={0.2} />
            <circle cx={px(ax)} cy={px(ay)} r={4.5} fill={col} stroke={MATH_C.bg} strokeWidth={1.5} />
            <line
              x1={px(ax)}
              y1={px(ay)}
              x2={px(clampedTx)}
              y2={px(ty - 4)}
              stroke={col}
              strokeWidth={1.4}
              strokeDasharray="4 3"
              opacity={0.78}
            />
            <text
              x={px(clampedTx)}
              y={px(ty)}
              textAnchor={textAnchor}
              fill={col}
              stroke={MATH_C.bg}
              strokeWidth={6}
              paintOrder="stroke"
              fontFamily={MATH_FONT.cn}
              fontSize={15}
              fontWeight={700}
            >
              {a.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
