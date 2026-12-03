import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface RDMHeatmapProps {
  title: string;
  subtitle?: string;
  labels: string[];
  /** N×N 归一化不相似度矩阵，值域 [0, 1]（0 = 高度相似/藏青，1 = 高度不同/陶土红） */
  matrix: number[][];
  progress?: number;
  cellSize?: number;
}

function heatColor(v: number): string {
  const t = clamp(v, 0, 1);
  // Editorial ramp: deep navy (#1E3A5F) -> warm cream (#F2EEE5) -> terracotta (#C85A3A)
  if (t < 0.5) {
    const k = t * 2;
    const r = Math.round(lerp(30, 242, k));
    const g = Math.round(lerp(58, 238, k));
    const b = Math.round(lerp(95, 229, k));
    return `rgb(${r},${g},${b})`;
  }
  const k = (t - 0.5) * 2;
  const r = Math.round(lerp(242, 200, k));
  const g = Math.round(lerp(238, 90, k));
  const b = Math.round(lerp(229, 58, k));
  return `rgb(${r},${g},${b})`;
}

/**
 * 表征不相似矩阵（RDM / RSA）无框期刊风热图组件
 */
export const RDMHeatmap: React.FC<RDMHeatmapProps> = ({
  title,
  subtitle,
  labels,
  matrix,
  progress = 1,
  cellSize = 44,
}) => {
  const n = matrix.length;
  const p = clamp(progress, 0, 1);

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        borderTop: `1.5px solid ${PSYCH_C.ink}`,
        borderBottom: `1.5px solid ${PSYCH_C.ink}`,
        padding: '14px 10px 16px',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: PSYCH_FONT.serif, fontSize: 18, fontWeight: 800, color: PSYCH_C.ink }}>{title}</div>
        {subtitle ? <div style={{ fontFamily: PSYCH_FONT.mono, fontSize: 12.5, color: PSYCH_C.muted, marginTop: 3 }}>{subtitle}</div> : null}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: `56px repeat(${n}, ${cellSize}px)`, gap: 3, alignItems: 'center' }}>
        <div />
        {labels.map((lb, c) => (
          <div key={`h-${c}`} style={{ textAlign: 'center', fontFamily: PSYCH_FONT.cn, fontSize: 12.5, fontWeight: 700, color: PSYCH_C.muted }}>
            {lb}
          </div>
        ))}
        {matrix.map((row, r) => (
          <React.Fragment key={`r-${r}`}>
            <div style={{ textAlign: 'right', paddingRight: 8, fontFamily: PSYCH_FONT.cn, fontSize: 12.5, fontWeight: 700, color: PSYCH_C.muted }}>
              {labels[r] ?? ''}
            </div>
            {row.map((val, c) => {
              const diagOrder = (r + c) / Math.max(1, 2 * n - 2);
              const cellOp = clamp((p * 1.35 - diagOrder * 0.55) / 0.35, 0, 1);
              return (
                <div
                  key={`${r}-${c}`}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    borderRadius: 2,
                    backgroundColor: heatColor(val),
                    opacity: cellOp,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: PSYCH_FONT.mono,
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: val < 0.25 || val > 0.78 ? '#FFFFFF' : PSYCH_C.ink,
                  }}
                >
                  {val.toFixed(1)}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
