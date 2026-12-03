import React from 'react';
import { C, LW, FONT_CN, FONT_MONO } from '../theme';
import { clamp, lerp, px } from '../lib/anim';

/**
 * 分屏对比（源自 F3 分屏对比）
 *
 * 中间一条分割线，两侧各自揭开。F3 原本靠「雨夜 vs 暖光」的电影感区分，
 * V11 版去掉实拍质感，只保留骨架：一条线 + 左右两块 + 各自标题 + 结论标签。
 *
 * 用于：对照组 vs 实验组、有 TEL 保护 vs 没有、（5%–20%）vs（>90%）。
 */
export type SplitCompareProps = {
  progress: number;
  left: React.ReactNode;
  right: React.ReactNode;
  leftLabel?: string;
  rightLabel?: string;
  /** 中间那条线上压的短标签，比如 vs / 对照 */
  dividerLabel?: string;
  axis?: 'vertical' | 'horizontal';
  width?: number;
  height?: number;
  fontSize?: number;
};

export const SplitCompare: React.FC<SplitCompareProps> = ({
  progress,
  left,
  right,
  leftLabel,
  rightLabel,
  dividerLabel,
  axis = 'vertical',
  width = 640,
  height = 540,
  fontSize = 20,
}) => {
  const p = clamp(progress);
  const uid = React.useId().replace(/[:«»]/g, '');

  const isV = axis === 'vertical';
  const half = isV ? width / 2 : height / 2;

  const dividerT = clamp(p / 0.3);
  const leftT = clamp((p - 0.18) / 0.36);
  const rightT = clamp((p - 0.38) / 0.36);
  const labelT = clamp((p - 0.78) / 0.22);

  // 分割线从中心向两端生长
  const divA = 0.5 - 0.5 * dividerT;
  const divB = 0.5 + 0.5 * dividerT;

  // 两侧分别用裁切揭开
  const leftClipW = isV ? half * leftT : width;
  const leftClipH = isV ? height : half * leftT;
  const rightClipW = isV ? half * rightT : width;
  const rightClipH = isV ? height : half * rightT;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <clipPath id={`split-l-${uid}`}>
          <rect x={0} y={0} width={px(leftClipW)} height={px(leftClipH)} />
        </clipPath>
        <clipPath id={`split-r-${uid}`}>
          <rect
            x={isV ? px(half) : 0}
            y={isV ? 0 : px(half)}
            width={px(rightClipW)}
            height={px(rightClipH)}
          />
        </clipPath>
      </defs>

      <rect width={width} height={height} fill={C.paper} />

      <g clipPath={`url(#split-l-${uid})`}>{left}</g>
      {/* 右栏整体平移到自己的半屏，这样 left / right 都可以用 0–half 的局部坐标写 */}
      <g clipPath={`url(#split-r-${uid})`}>
        <g transform={isV ? `translate(${half}, 0)` : `translate(0, ${half})`}>{right}</g>
      </g>

      {leftLabel && leftT > 0.4 && (
        <text
          x={px(width * 0.06)}
          y={px(height * 0.09)}
          fontFamily={FONT_MONO}
          fontSize={fontSize * 0.9}
          fill={C.ink}
          opacity={clamp((leftT - 0.4) / 0.6)}
        >
          {leftLabel}
        </text>
      )}
      {rightLabel && rightT > 0.4 && (
        <text
          x={isV ? px(half + width * 0.06) : px(width * 0.06)}
          y={isV ? px(height * 0.09) : px(height * 0.56)}
          fontFamily={FONT_MONO}
          fontSize={fontSize * 0.9}
          fill={C.ink}
          opacity={clamp((rightT - 0.4) / 0.6)}
        >
          {rightLabel}
        </text>
      )}

      {/* 分割线 */}
      {dividerT > 0 &&
        (isV ? (
          <line
            x1={px(width / 2)}
            y1={px(height * divA)}
            x2={px(width / 2)}
            y2={px(height * divB)}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
        ) : (
          <line
            x1={px(width * divA)}
            y1={px(height / 2)}
            x2={px(width * divB)}
            y2={px(height / 2)}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
        ))}

      {/* 中间的短标签（vs / 对照） */}
      {dividerLabel && labelT > 0 && (
        <g opacity={labelT}>
          <rect
            x={px(isV ? width / 2 - 26 : width / 2 - 26)}
            y={px(isV ? height / 2 - 15 : height / 2 - 15)}
            width={px(52)}
            height={px(30)}
            fill={C.paper}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <text
            x={px(width / 2)}
            y={px(isV ? height / 2 + 7 : height / 2 + 7)}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize={fontSize * 0.85}
            fill={C.ink}
          >
            {dividerLabel}
          </text>
        </g>
      )}
    </svg>
  );
};
