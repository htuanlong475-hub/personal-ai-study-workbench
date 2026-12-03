import React from 'react';
import { clamp, lerp, px } from '../../lib/anim';
import { MATH_C, MATH_FONT } from './theme';

export interface EnergyLandscapeProps {
  width?: number;
  height?: number;
  title?: string;
  xDomain?: [number, number];
  /** 势能 / 损失函数 U(x) */
  potentialFn: (x: number) => number;
  /** 状态球当前 x 位置 */
  ballX: number;
  ballLabel?: string;
  curveColor?: string;
  ballColor?: string;
  minimaMarkers?: Array<{ x: number; label: string; color?: string }>;
  xLabel?: string;
  yLabel?: string;
}

/**
 * 3b1b 无边框势能面 / 损失地形与滚动状态球（梯度下降、自由能最小化、相变双势阱）
 */
export const EnergyLandscape: React.FC<EnergyLandscapeProps> = ({
  width = 820,
  height = 460,
  title,
  xDomain = [-2.2, 2.2],
  potentialFn,
  ballX,
  ballLabel,
  curveColor = MATH_C.cyan,
  ballColor = MATH_C.amber,
  minimaMarkers = [],
  xLabel = '状态 / 参数 θ',
  yLabel = '能量 / 损失 U(θ)',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const pad = { left: 66, right: 34, top: title ? 50 : 28, bottom: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const [xMin, xMax] = xDomain;

  const N = 120;
  const pts: Array<[number, number]> = [];
  let yMin = Infinity;
  let yMax = -Infinity;
  for (let i = 0; i <= N; i++) {
    const x = lerp(xMin, xMax, i / N);
    const y = potentialFn(x);
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
    pts.push([x, y]);
  }
  const yPad = Math.max(0.2, (yMax - yMin) * 0.18);
  yMin -= yPad;
  yMax += yPad;

  const mapX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

  const lineD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${px(mapX(x))} ${px(mapY(y))}`).join(' ');
  const fillD = `${lineD} L ${px(pad.left + plotW)} ${px(pad.top + plotH)} L ${px(pad.left)} ${px(pad.top + plotH)} Z`;

  const bx = clamp(ballX, xMin, xMax);
  const by = potentialFn(bx);
  const sbx = mapX(bx);
  const sby = mapY(by);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}
    >
      <defs>
        <linearGradient id={`egrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={curveColor} stopOpacity={0.3} />
          <stop offset="100%" stopColor={curveColor} stopOpacity={0.0} />
        </linearGradient>
      </defs>

      {title ? (
        <text x={pad.left} y={32} fill={MATH_C.text} fontFamily={MATH_FONT.cn} fontSize={19} fontWeight={700}>
          {title}
        </text>
      ) : null}

      {/* 无边框底基线 */}
      <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke={MATH_C.axis} strokeWidth={1.3} opacity={0.65} />

      <path d={fillD} fill={`url(#egrad-${uid})`} />
      <path d={lineD} fill="none" stroke={curveColor} strokeWidth={3.6} strokeLinecap="round" />

      {minimaMarkers.map((m, i) => {
        const mx = mapX(m.x);
        const my = mapY(potentialFn(m.x));
        const col = m.color ?? MATH_C.emerald;
        return (
          <g key={i}>
            <line x1={px(mx)} y1={px(my)} x2={px(mx)} y2={pad.top + plotH} stroke={col} strokeDasharray="4 4" strokeWidth={1.5} opacity={0.7} />
            <text
              x={px(mx)}
              y={pad.top + plotH - 8}
              textAnchor="middle"
              fill={col}
              stroke={MATH_C.bg}
              strokeWidth={5}
              paintOrder="stroke"
              fontFamily={MATH_FONT.cn}
              fontSize={13.5}
              fontWeight={700}
            >
              {m.label}
            </text>
          </g>
        );
      })}

      {/* 滚动状态球 */}
      <circle cx={px(sbx)} cy={px(sby - 10)} r={19} fill={ballColor} fillOpacity={0.22} />
      <circle cx={px(sbx)} cy={px(sby - 10)} r={10} fill={ballColor} stroke={MATH_C.white} strokeWidth={2.2} />
      {ballLabel ? (
        <text
          x={px(sbx)}
          y={px(sby - 30)}
          textAnchor="middle"
          fill={ballColor}
          stroke={MATH_C.bg}
          strokeWidth={5}
          paintOrder="stroke"
          fontFamily={MATH_FONT.cn}
          fontSize={14.5}
          fontWeight={700}
        >
          {ballLabel}
        </text>
      ) : null}

      <text x={pad.left + plotW / 2} y={height - 14} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={14.5}>
        {xLabel}
      </text>
      <text x={20} y={pad.top + plotH / 2} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={14.5} transform={`rotate(-90 20 ${pad.top + plotH / 2})`}>
        {yLabel}
      </text>
    </svg>
  );
};
