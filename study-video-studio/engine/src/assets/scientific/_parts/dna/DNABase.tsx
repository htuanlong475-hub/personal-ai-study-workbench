import React from 'react';
import type { Vec2 } from '../../../../lib/geometry';
import { pointsToPath, pointsToPolygon } from '../../../../lib/geometry';
import { darken, lighten } from '../../../../lib/color';
import type { BaseLetter } from './dna.types';
import { createBaseShape } from './dna.geometry';

export interface DNABaseProps {
  /** 碱基字母；给了 points 时可省略 */
  letter?: BaseLetter;
  /** 已经投影到屏幕的轮廓点（局部坐标原点 = 糖苷键一侧） */
  points?: Vec2[];
  /** 嘌呤并环的共用边 */
  innerEdge?: [Vec2, Vec2];
  /** 未提供 points 时用于生成形状的逻辑长度 */
  length?: number;
  /** 未提供 points 时用于生成形状的逻辑宽度 */
  width?: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  /** 高亮：0 = 原色，1 = 明显提亮 */
  emphasis?: number;
  className?: string;
}

/**
 * 单个碱基。嘧啶是单六元环，嘌呤是六元环 + 五元环并合。
 * 当给出 points 时直接按屏幕坐标渲染（供 DNAHelix 做深度排序），
 * 否则按 letter + length/width 现场生成形状，便于单独调用。
 */
export const DNABase: React.FC<DNABaseProps> = ({
  letter = 'A',
  points,
  innerEdge,
  length = 60,
  width = 40,
  fill,
  stroke,
  strokeWidth = 1.6,
  opacity = 1,
  emphasis = 0,
  className,
}) => {
  const shape = (() => {
    if (points) return { outline: points, innerEdge };
    const generated = createBaseShape(letter, 200);
    const rawLength = generated.outline.reduce((m, p) => Math.max(m, p.x), 0) || 1;
    const rawWidth = generated.outline.reduce((m, p) => Math.max(m, Math.abs(p.y)), 0) * 2 || 1;
    const sx = length / rawLength;
    const sy = width / rawWidth;
    const mapped = generated.outline.map((p) => ({ x: p.x * sx, y: p.y * sy }));
    const edge = generated.innerEdge
      ? (generated.innerEdge.map((p) => ({ x: p.x * sx, y: p.y * sy })) as [Vec2, Vec2])
      : undefined;
    return { outline: mapped, innerEdge: edge };
  })();

  const baseFill = emphasis > 0 ? lighten(fill, 0.28 * emphasis) : fill;
  const baseStroke = stroke ?? darken(baseFill, 0.42);

  return (
    <g opacity={opacity} className={className}>
      <path
        d={pointsToPolygon(shape.outline)}
        fill={baseFill}
        stroke={baseStroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {shape.innerEdge ? (
        <path
          d={pointsToPath(shape.innerEdge)}
          fill="none"
          stroke={baseStroke}
          strokeWidth={strokeWidth * 0.75}
          strokeLinecap="round"
          opacity={0.8}
        />
      ) : null}
    </g>
  );
};
