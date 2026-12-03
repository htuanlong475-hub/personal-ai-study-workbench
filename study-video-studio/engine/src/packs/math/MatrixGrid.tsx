import React from 'react';
import { clamp } from '../../lib/anim';
import { easeEO } from '../../motion';
import { MATH_C, MATH_FONT } from './theme';

export interface MatrixGridProps {
  title?: string;
  values: Array<Array<string | number>>;
  highlightRow?: number;
  highlightCol?: number;
  highlightCells?: Array<[number, number]>;
  accentColor?: string;
  progress?: number;
  cellSize?: number;
  caption?: string;
}

/**
 * 3b1b 无边框数学矩阵组件：
 * - 彻底移除外框底板与逐格矩形边框，仅保留锐利方括号 + 等宽对齐数字
 * - 仅对高亮行/列/元素施加柔和底色微晕，零网格式方格线
 */
export const MatrixGrid: React.FC<MatrixGridProps> = ({
  title,
  values,
  highlightRow,
  highlightCol,
  highlightCells = [],
  accentColor = MATH_C.cyan,
  progress = 1,
  cellSize = 64,
  caption,
}) => {
  const p = easeEO(clamp(progress, 0, 1));
  const rows = values.length;
  const cols = values[0]?.length ?? 0;
  const cellSet = new Set(highlightCells.map(([r, c]) => `${r},${c}`));

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        opacity: p,
        transform: `scale(${(0.95 + 0.05 * p).toFixed(4)})`,
      }}
    >
      {title ? (
        <div style={{ fontFamily: MATH_FONT.cn, fontSize: 17, fontWeight: 700, color: accentColor, letterSpacing: '0.03em' }}>
          {title}
        </div>
      ) : null}

      <div
        style={{
          position: 'relative',
          padding: '12px 22px',
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${Math.round(cellSize * 0.78)}px)`,
          gap: 4,
        }}
      >
        {/* 左右锐利 3b1b 方括号 */}
        <div
          style={{
            position: 'absolute',
            left: 2,
            top: 4,
            bottom: 4,
            width: 11,
            borderLeft: `2.5px solid ${MATH_C.text}`,
            borderTop: `2.5px solid ${MATH_C.text}`,
            borderBottom: `2.5px solid ${MATH_C.text}`,
            opacity: 0.88,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 2,
            top: 4,
            bottom: 4,
            width: 11,
            borderRight: `2.5px solid ${MATH_C.text}`,
            borderTop: `2.5px solid ${MATH_C.text}`,
            borderBottom: `2.5px solid ${MATH_C.text}`,
            opacity: 0.88,
          }}
        />

        {values.map((row, r) =>
          row.map((val, c) => {
            const isHi = r === highlightRow || c === highlightCol || cellSet.has(`${r},${c}`);
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: MATH_FONT.mono,
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: 22,
                  fontWeight: isHi ? 800 : 600,
                  color: isHi ? accentColor : MATH_C.text,
                  backgroundColor: isHi ? 'rgba(56, 189, 248, 0.13)' : 'transparent',
                  borderRadius: isHi ? 6 : 0,
                  textShadow: isHi ? `0 0 14px rgba(56, 189, 248, 0.35)` : undefined,
                }}
              >
                {val}
              </div>
            );
          }),
        )}
      </div>

      {caption ? (
        <div style={{ fontFamily: MATH_FONT.cn, fontSize: 15, color: MATH_C.muted }}>{caption}</div>
      ) : null}
    </div>
  );
};
