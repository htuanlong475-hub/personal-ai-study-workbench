import React from 'react';
import { clamp, px } from '../../lib/anim';
import { MATH_C, MATH_FONT } from './theme';

export interface HarmonicComponent {
  freqHz: number;
  amp: number;
  phase?: number;
  color: string;
  label?: string;
}

export interface SignalSpectrumProps {
  width?: number;
  height?: number;
  title?: string;
  components: HarmonicComponent[];
  progress?: number;
  phaseShift?: number;
}

/**
 * 3b1b 无边框时域波形 ↔ 频域 FFT 频谱双联组件（服务神经振荡 / EEG 时频分析 / 傅里叶直觉）
 */
export const SignalSpectrum: React.FC<SignalSpectrumProps> = ({
  width = 920,
  height = 460,
  title = '时域信号与频域分解',
  components,
  progress = 1,
  phaseShift = 0,
}) => {
  const p = clamp(progress, 0, 1);
  const halfW = width / 2;
  const pad = { left: 46, right: 26, top: 54, bottom: 48 };
  const plotH = height - pad.top - pad.bottom;

  // Left: composite time-domain signal
  const tW = halfW - pad.left - 24;
  const N = 160;
  const maxAmp = Math.max(1, components.reduce((s, c) => s + Math.abs(c.amp), 0));
  const wavePts: string[] = [];
  const count = Math.max(2, Math.round(p * N));
  for (let i = 0; i <= count; i++) {
    const t = i / N;
    const yVal = components.reduce(
      (sum, c) => sum + c.amp * Math.sin(2 * Math.PI * c.freqHz * t * 0.5 + (c.phase ?? 0) + phaseShift),
      0,
    );
    const sx = pad.left + t * tW;
    const sy = pad.top + plotH / 2 - (yVal / maxAmp) * (plotH * 0.42);
    wavePts.push(`${i === 0 ? 'M' : 'L'} ${px(sx)} ${px(sy)}`);
  }

  // Right: spectrum bars
  const sLeft = halfW + 30;
  const sW = halfW - 30 - pad.right;
  const maxFreq = Math.max(30, ...components.map((c) => c.freqHz + 6));
  const maxSingle = Math.max(1, ...components.map((c) => c.amp));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', height: '100%', maxWidth: width, maxHeight: height }}>
      <text x={pad.left} y={34} fill={MATH_C.text} fontFamily={MATH_FONT.cn} fontSize={19} fontWeight={700}>
        {title}
      </text>

      {/* 极细分隔线 */}
      <line x1={halfW} y1={pad.top} x2={halfW} y2={pad.top + plotH} stroke={MATH_C.hairline} strokeDasharray="4 4" />

      {/* 左侧时域 */}
      <line x1={pad.left} y1={pad.top + plotH / 2} x2={pad.left + tW} y2={pad.top + plotH / 2} stroke={MATH_C.hairline} />
      <path d={wavePts.join(' ')} fill="none" stroke={MATH_C.cyan} strokeWidth={3.2} strokeLinecap="round" />
      <text x={pad.left + tW / 2} y={height - 14} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={14}>
        时间 (s) · 混合信号 s(t)
      </text>

      {/* 右侧频域 */}
      <line x1={sLeft} y1={pad.top + plotH} x2={sLeft + sW} y2={pad.top + plotH} stroke={MATH_C.axis} strokeWidth={1.5} />
      {components.map((c, i) => {
        const bx = sLeft + (c.freqHz / maxFreq) * (sW - 24) + 12;
        const bh = (c.amp / maxSingle) * (plotH * 0.78) * p;
        return (
          <g key={i}>
            <rect x={px(bx - 12)} y={px(pad.top + plotH - bh)} width={24} height={px(bh)} rx={3} fill={c.color} fillOpacity={0.88} />
            <text x={px(bx)} y={px(pad.top + plotH - bh - 10)} textAnchor="middle" fill={c.color} fontFamily={MATH_FONT.mono} fontSize={13.5} fontWeight={700}>
              {c.label || `${c.freqHz}Hz`}
            </text>
          </g>
        );
      })}
      <text x={sLeft + sW / 2} y={height - 14} textAnchor="middle" fill={MATH_C.muted} fontFamily={MATH_FONT.cn} fontSize={14}>
        频率 (Hz) · 傅里叶能量谱 |F(ω)|
      </text>
    </svg>
  );
};
