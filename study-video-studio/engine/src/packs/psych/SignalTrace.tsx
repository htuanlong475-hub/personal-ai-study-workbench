import React from 'react';
import { clamp, px } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface TraceChannel {
  id: string;
  label: string;
  color: string;
  /** (t: 0..1) => amplitude in [-1, 1] */
  fn: (t: number) => number;
}

export interface TraceWindow {
  from: number; // 0..1
  to: number;   // 0..1
  label: string;
  color: string;
}

export interface SignalTraceProps {
  width?: number;
  height?: number;
  title?: string;
  channels: TraceChannel[];
  windows?: TraceWindow[];
  xLabels?: string[];
  progress?: number;
}

/**
 * 出版级无框多通道 EEG / ERP / fMRI BOLD 神经信号曲线组件（Booktabs 规则线 + 莫兰迪时间窗）
 */
export const SignalTrace: React.FC<SignalTraceProps> = ({
  width = 860,
  height = 420,
  title = '神经电生理 / BOLD 信号波形',
  channels,
  windows = [],
  xLabels = ['-100 ms', '0 ms (刺激)', '200 ms', '400 ms', '600 ms'],
  progress = 1,
}) => {
  const p = clamp(progress, 0, 1);
  const pad = { left: 108, right: 28, top: 58, bottom: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const rowH = plotH / Math.max(1, channels.length);
  const N = 160;
  const count = Math.max(2, Math.round(p * N));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', height: '100%' }}>
      <text x={12} y={30} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={18.5} fontWeight={800}>
        {title}
      </text>
      <line x1={12} y1={42} x2={width - 12} y2={42} stroke={PSYCH_C.ink} strokeOpacity={0.75} strokeWidth={1.5} />

      {windows.map((w, i) => {
        const x1 = pad.left + w.from * plotW;
        const x2 = pad.left + w.to * plotW;
        return (
          <g key={i}>
            <rect x={px(x1)} y={pad.top} width={px(x2 - x1)} height={plotH} fill={w.color} fillOpacity={0.1} />
            <text x={px((x1 + x2) / 2)} y={pad.top + 16} textAnchor="middle" fill={w.color} fontFamily={PSYCH_FONT.mono} fontSize={12.5} fontWeight={700}>
              {w.label}
            </text>
          </g>
        );
      })}

      {channels.map((ch, idx) => {
        const cy = pad.top + rowH * (idx + 0.5);
        const ampH = rowH * 0.36;
        const pts: string[] = [];
        for (let i = 0; i <= count; i++) {
          const t = i / N;
          const x = pad.left + t * plotW;
          const y = cy - ch.fn(t) * ampH;
          pts.push(`${i === 0 ? 'M' : 'L'} ${px(x)} ${px(y)}`);
        }
        return (
          <g key={ch.id}>
            <line x1={pad.left} y1={px(cy)} x2={pad.left + plotW} y2={px(cy)} stroke={PSYCH_C.hairline} strokeDasharray="3 4" />
            <text x={pad.left - 14} y={px(cy + 5)} textAnchor="end" fill={ch.color} fontFamily={PSYCH_FONT.mono} fontSize={13.5} fontWeight={700}>
              {ch.label}
            </text>
            <path d={pts.join(' ')} fill="none" stroke={ch.color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}

      <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke={PSYCH_C.ink} strokeOpacity={0.78} strokeWidth={1.5} />
      {xLabels.map((lbl, i) => {
        const x = pad.left + (i / Math.max(1, xLabels.length - 1)) * plotW;
        return (
          <text
            key={i}
            x={px(x)}
            y={height - 14}
            textAnchor="middle"
            fill={PSYCH_C.muted}
            fontFamily={PSYCH_FONT.mono}
            fontSize={12.5}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {lbl}
          </text>
        );
      })}
    </svg>
  );
};
