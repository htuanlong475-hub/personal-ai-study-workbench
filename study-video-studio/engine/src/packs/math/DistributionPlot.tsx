import React from 'react';
import { clamp, lerp, px } from '../../lib/anim';
import { MATH_C, MATH_FONT } from './theme';

export interface DistributionCurveSpec {
  id: string;
  label: string;
  color: string;
  kind: 'gaussian' | 'student_t';
  mean?: number;
  sigma?: number;
  df?: number; // for student_t
  dashed?: boolean;
  fillOpacity?: number;
  progress?: number;
}

export interface DistributionMarker {
  x: number;
  label: string;
  sublabel?: string;
  color: string;
  progress?: number;
}

export interface DistributionPlotProps {
  width?: number;
  height?: number;
  title?: string;
  xDomain?: [number, number];
  xLabel?: string;
  yLabel?: string;
  curves: DistributionCurveSpec[];
  markers?: DistributionMarker[];
  highlightInterval?: { from: number; to: number; label?: string; color: string };
}

function pdfGaussian(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function pdfStudentT(x: number, mu: number, sigma: number, df: number): number {
  const z = (x - mu) / sigma;
  const logC = logGamma((df + 1) / 2) - logGamma(df / 2) - 0.5 * Math.log(df * Math.PI) - Math.log(sigma);
  return Math.exp(logC - ((df + 1) / 2) * Math.log(1 + (z * z) / df));
}

/**
 * 3b1b 无边框概率分布与贝叶斯/抗离群对比图：
 * - 零外框圆角卡片、零胶囊标签，基线轴与发光密度曲线直接漂浮在暗黑虚空之上
 */
export const DistributionPlot: React.FC<DistributionPlotProps> = ({
  width = 860,
  height = 480,
  title,
  xDomain = [-5, 5],
  xLabel,
  yLabel = '概率密度',
  curves,
  markers = [],
  highlightInterval,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const pad = { left: 66, right: 34, top: title ? 76 : 48, bottom: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const [xMin, xMax] = xDomain;
  const N = 160;

  const evalCurve = (c: DistributionCurveSpec, x: number) =>
    c.kind === 'student_t'
      ? pdfStudentT(x, c.mean ?? 0, c.sigma ?? 1, c.df ?? 5)
      : pdfGaussian(x, c.mean ?? 0, c.sigma ?? 1);

  let yPeak = 0.05;
  const sampled = curves.map((c) => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= N; i++) {
      const x = lerp(xMin, xMax, i / N);
      const y = evalCurve(c, x);
      if (y > yPeak) yPeak = y;
      pts.push([x, y]);
    }
    return { spec: c, pts };
  });
  const yMax = yPeak * 1.18;

  const mapX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + (1 - y / yMax) * plotH;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}
    >
      <defs>
        <filter id={`dglow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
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

      {/* 基线与中心参考虚线 */}
      <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke={MATH_C.axis} strokeWidth={1.5} />
      {xMin < 0 && xMax > 0 ? (
        <line x1={px(mapX(0))} y1={pad.top} x2={px(mapX(0))} y2={pad.top + plotH} stroke={MATH_C.gridMajor} strokeDasharray="4 4" strokeWidth={1.1} opacity={0.55} />
      ) : null}

      {/* 可选 HDI 区间 */}
      {highlightInterval ? (
        <g>
          <rect
            x={px(mapX(highlightInterval.from))}
            y={pad.top}
            width={px(mapX(highlightInterval.to) - mapX(highlightInterval.from))}
            height={plotH}
            fill={highlightInterval.color}
            fillOpacity={0.12}
          />
          {highlightInterval.label ? (
            <text
              x={px((mapX(highlightInterval.from) + mapX(highlightInterval.to)) / 2)}
              y={pad.top + 22}
              textAnchor="middle"
              fill={highlightInterval.color}
              fontFamily={MATH_FONT.cn}
              fontSize={14}
              fontWeight={700}
            >
              {highlightInterval.label}
            </text>
          ) : null}
        </g>
      ) : null}

      {/* 分布曲线 */}
      {sampled.map(({ spec, pts }) => {
        const p = clamp(spec.progress ?? 1, 0, 1);
        if (p <= 0.01) return null;
        const count = Math.max(2, Math.round(p * pts.length));
        const subPts = pts.slice(0, count);
        const lineD = subPts
          .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${px(mapX(x))} ${px(mapY(y))}`)
          .join(' ');
        const areaD = `${lineD} L ${px(mapX(subPts[subPts.length - 1][0]))} ${px(pad.top + plotH)} L ${px(mapX(subPts[0][0]))} ${px(pad.top + plotH)} Z`;
        return (
          <g key={spec.id}>
            <path d={areaD} fill={spec.color} fillOpacity={spec.fillOpacity ?? 0.14} />
            <path
              d={lineD}
              fill="none"
              stroke={spec.color}
              strokeWidth={3.4}
              strokeDasharray={spec.dashed ? '8 6' : undefined}
              filter={`url(#dglow-${uid})`}
            />
          </g>
        );
      })}

      {/* 无边框垂直标记线（如 +50° 离群点，暗底描边光晕直浮画布） */}
      {markers.map((m, i) => {
        const mp = clamp(m.progress ?? 1, 0, 1);
        if (mp <= 0.02) return null;
        const estW = (s: string, sz: number) =>
          Array.from(s).reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? sz * 1.05 : sz * 0.62), 0);
        const mx = mapX(m.x);
        const maxTextW = Math.max(estW(m.label, 15), m.sublabel ? estW(m.sublabel, 13) : 0);
        const nearRight = mx > pad.left + plotW - maxTextW * 0.6 - 16;
        const nearLeft = mx < pad.left + maxTextW * 0.6 + 16;
        const textAnchor = nearRight ? 'end' : nearLeft ? 'start' : 'middle';
        const tx = nearRight ? mx - 10 : nearLeft ? mx + 10 : mx;
        const labelTop = pad.top + 24;
        return (
          <g key={i} opacity={mp}>
            <line
              x1={px(mx)}
              y1={labelTop + (m.sublabel ? 32 : 12)}
              x2={px(mx)}
              y2={pad.top + plotH}
              stroke={m.color}
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <circle cx={px(mx)} cy={pad.top + plotH} r={8.5} fill={m.color} fillOpacity={0.22} />
            <circle cx={px(mx)} cy={pad.top + plotH} r={4.5} fill={m.color} stroke={MATH_C.bg} strokeWidth={1.5} />
            <text
              x={px(tx)}
              y={labelTop}
              textAnchor={textAnchor}
              fill={m.color}
              stroke={MATH_C.bg}
              strokeWidth={6}
              paintOrder="stroke"
              fontFamily={MATH_FONT.cn}
              fontSize={15}
              fontWeight={700}
            >
              {m.label}
            </text>
            {m.sublabel ? (
              <text
                x={px(tx)}
                y={labelTop + 21}
                textAnchor={textAnchor}
                fill={MATH_C.muted}
                stroke={MATH_C.bg}
                strokeWidth={5}
                paintOrder="stroke"
                fontFamily={MATH_FONT.cn}
                fontSize={13}
              >
                {m.sublabel}
              </text>
            ) : null}
          </g>
        );
      })}

      {/* 图例 */}
      {(() => {
        const estW = (s: string) =>
          Array.from(s).reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 15.2 : 8.6), 0);
        let cx = pad.left;
        const ly = title ? 56 : 24;
        return curves.map((c) => {
          const x0 = cx;
          cx += estW(c.label) + 52;
          return (
            <g key={`l-${c.id}`} transform={`translate(${px(x0)}, ${ly})`}>
              <line x1={0} y1={0} x2={20} y2={0} stroke={c.color} strokeWidth={3.2} strokeDasharray={c.dashed ? '6 4' : undefined} />
              <text x={26} y={5} fill={MATH_C.text} fontFamily={MATH_FONT.cn} fontSize={14.5} fontWeight={600}>
                {c.label}
              </text>
            </g>
          );
        });
      })()}

      {/* X 刻度 */}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const v = Number(lerp(xMin, xMax, t).toFixed(1));
        return (
          <text key={i} x={px(mapX(v))} y={pad.top + plotH + 22} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.mono} fontSize={13.5}>
            {v}
          </text>
        );
      })}
      {xLabel ? (
        <text x={pad.left + plotW / 2} y={height - 12} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={15} fontWeight={600}>
          {xLabel}
        </text>
      ) : null}
      {yLabel ? (
        <text x={20} y={pad.top + plotH / 2} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={14} transform={`rotate(-90 20 ${pad.top + plotH / 2})`}>
          {yLabel}
        </text>
      ) : null}
    </svg>
  );
};
