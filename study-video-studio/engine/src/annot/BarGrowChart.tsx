import React from 'react';
import { C, LW, FONT_CN, FONT_MONO } from '../theme';
import { clamp, lerp, px } from '../lib/anim';

/**
 * 柱状图生长（源自 F1 图表生长 / L40 数据叙事）
 *
 * 三件事按顺序发生：柱子逐根从底部长出 → 数字从 0 跳到目标 → 柱顶连成折线。
 * F1 原本是深色底 + Canvas，这里改成 V11 的纸底 + 纯 SVG + 语义配色。
 *
 * 用于对比类数据：质粒保留率 5%–20% vs >90%、激活 vs 抑制强度、对照组 vs 实验组。
 */
export type BarDatum = { label: string; value: number; color?: string };

export type BarGrowChartProps = {
  progress: number;
  data: BarDatum[];
  width?: number;
  height?: number;
  maxValue?: number;
  unit?: string;
  showTrendLine?: boolean;
  labelSize?: number;
};

export const BarGrowChart: React.FC<BarGrowChartProps> = ({
  progress,
  data,
  width = 640,
  height = 540,
  maxValue,
  unit = '',
  showTrendLine = true,
  labelSize = 20,
}) => {
  const p = clamp(progress);
  const padX = width * 0.1;
  const padTop = height * 0.16;
  const padBottom = height * 0.2;

  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const baseY = padTop + plotH;

  const max = maxValue ?? Math.max(...data.map((d) => d.value), 1);
  const slot = plotW / Math.max(1, data.length);
  const barW = slot * 0.52;

  const trendT = clamp((p - 0.68) / 0.32);
  const tops: { x: number; y: number }[] = [];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill={C.paper} />

      {/* 基线 + 三条参考线 */}
      {[0, 0.33, 0.66, 1].map((k) => {
        const y = baseY - plotH * k;
        return (
          <line
            key={k}
            x1={padX}
            y1={y}
            x2={padX + plotW}
            y2={y}
            stroke={C.ink}
            strokeOpacity={k === 0 ? 0.55 : 0.12}
            strokeWidth={k === 0 ? LW.thin : LW.hair}
            strokeDasharray={k === 0 ? undefined : '6 8'}
          />
        );
      })}

      {data.map((d, i) => {
        const start = i * 0.1;
        const grow = clamp((p - start) / 0.34);
        const eased = grow * grow * (3 - 2 * grow); // smoothstep，无过冲
        const h = (d.value / max) * plotH * eased;
        const x = padX + slot * i + (slot - barW) / 2;
        const y = baseY - h;
        const color = d.color ?? C.blue;
        tops.push({ x: x + barW / 2, y: baseY - (d.value / max) * plotH });

        return (
          <g key={d.label}>
            <rect
              x={px(x)}
              y={px(y)}
              width={px(barW)}
              height={px(Math.max(0, h))}
              fill={color}
              stroke={C.ink}
              strokeWidth={h > 2 ? LW.thin : 0}
            />
            {/* 数值：跟着柱子长出来 */}
            {grow > 0.02 && (
              <text
                x={x + barW / 2}
                y={y - labelSize * 0.7}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={labelSize}
                fill={C.ink}
              >
                {Math.round(d.value * eased)}
                {unit}
              </text>
            )}
            {/* 轴标签 */}
            <text
              x={x + barW / 2}
              y={baseY + labelSize * 1.4}
              textAnchor="middle"
              fontFamily={FONT_CN}
              fontSize={labelSize}
              fill={C.ink}
            >
              {d.label}
            </text>
          </g>
        );
      })}

      {/* 柱顶折线：先白底再墨线，保证压在任意颜色柱子上都看得清 */}
      {showTrendLine && trendT > 0 && tops.length > 1 && (
        <>
          <path
            d={tops.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.x)} ${px(pt.y)}`).join(' ')}
            fill="none"
            stroke={C.white}
            strokeWidth={LW.bold + 7}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={trendT}
          />
          <path
            d={tops.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.x)} ${px(pt.y)}`).join(' ')}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={trendT}
          />
        </>
      )}
    </svg>
  );
};
