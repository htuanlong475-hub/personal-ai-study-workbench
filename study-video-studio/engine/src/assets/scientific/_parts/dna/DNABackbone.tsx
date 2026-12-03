import React from 'react';
import type { Vec3 } from '../../../../lib/geometry';
import { TubePath } from '../common/TubePath';

export interface DNABackboneProps {
  /** 骨架中心线（三维；仅 x/y 参与投影，z 用于明暗与排序） */
  points: Vec3[];
  color: string;
  /** 管半径；缺省按包围盒尺寸推导 */
  thickness?: number;
  opacity?: number;
  /** 沿骨架细分的段数；>1 时会按深度排序，避免旋转时前后关系翻转 */
  segments?: number;
  outline?: boolean;
  highlightStrength?: number;
}

const depthOf = (z: number, extent: number): number => {
  const safe = Math.max(1e-6, extent);
  const v = (z + safe) / (2 * safe);
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

/**
 * 环状 / 螺旋糖-磷酸骨架的单条渲染单元。
 * 单独使用时传入整条中心线即可；DNAHelix 内部则按段调用它保持遮挡正确。
 */
export const DNABackbone: React.FC<DNABackboneProps> = ({
  points,
  color,
  thickness,
  opacity = 1,
  segments = 1,
  outline = true,
  highlightStrength = 0.5,
}) => {
  if (points.length < 2) return null;

  let extent = 1e-6;
  for (const p of points) extent = Math.max(extent, Math.abs(p.z));

  const r =
    thickness ??
    (() => {
      let span = 0;
      for (let i = 1; i < points.length; i += 1) {
        span += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      }
      return Math.max(1, span / 90);
    })();

  const count = Math.max(1, Math.round(segments));
  if (count === 1) {
    let zSum = 0;
    for (const p of points) zSum += p.z;
    return (
      <TubePath
        points={points}
        color={color}
        thickness={r}
        depth={depthOf(zSum / points.length, extent)}
        opacity={opacity}
        outline={outline}
        highlightStrength={highlightStrength}
      />
    );
  }

  // 按弧长均匀切段，逐段排序，保证旋转时前后交叉正确
  const chunks: { points: Vec3[]; z: number }[] = [];
  const chunkSize = Math.max(2, Math.floor(points.length / count) + 1);
  for (let start = 0; start < points.length - 1; start += chunkSize - 1) {
    const slice = points.slice(start, Math.min(points.length, start + chunkSize));
    if (slice.length < 2) break;
    let zSum = 0;
    for (const p of slice) zSum += p.z;
    chunks.push({ points: slice, z: zSum / slice.length });
  }
  chunks.sort((a, b) => a.z - b.z);

  return (
    <g opacity={opacity}>
      {chunks.map((chunk, i) => (
        <TubePath
          key={i}
          points={chunk.points}
          color={color}
          thickness={r}
          depth={depthOf(chunk.z, extent)}
          outline={outline}
          highlightStrength={highlightStrength}
        />
      ))}
    </g>
  );
};
