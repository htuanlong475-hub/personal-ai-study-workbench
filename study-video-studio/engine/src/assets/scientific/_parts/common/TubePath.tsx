import React from 'react';
import type { Vec3 } from '../../../../lib/geometry';
import { pointsToPath, project } from '../../../../lib/geometry';
import { darken, lighten } from '../../../../lib/color';

export interface TubePathProps {
  /** 逻辑坐标下的三维折线（正交投影后即为屏幕曲线） */
  points: Vec3[];
  color: string;
  /** 管半径（逻辑单位） */
  thickness: number;
  /** 0 = 最远，1 = 最近；用于远侧压暗 */
  depth?: number;
  opacity?: number;
  /** 是否绘制深色轮廓，靠近观察者的骨架需要 */
  outline?: boolean;
  /** 高光强度 0..1 */
  highlightStrength?: number;
  lineCap?: 'butt' | 'round' | 'square';
}

/**
 * 糖-磷酸骨架的“管状描边”：
 * 轮廓层 + 主色层 + 偏置高光层，三笔叠出圆柱的体积感。
 * 不使用渐变或滤镜，保证逐帧渲染确定。
 */
export const TubePath: React.FC<TubePathProps> = ({
  points,
  color,
  thickness,
  depth = 0.5,
  opacity = 1,
  outline = true,
  highlightStrength = 0.5,
  lineCap = 'round',
}) => {
  if (points.length < 2) return null;

  const d = pointsToPath(points.map(project));
  const r = Math.max(0.6, thickness);
  const outlineWidth = outline ? Math.max(0.8, r * 0.18) : 0;

  const hiOffset = r * 0.16;
  const hiColor = lighten(color, 0.55);
  const coreColor = depth < 0.5 ? darken(color, (0.5 - depth) * 0.3) : color;

  return (
    <g opacity={opacity}>
      {outline ? (
        <path
          d={d}
          fill="none"
          stroke={darken(color, 0.55)}
          strokeWidth={r * 2 + outlineWidth * 2}
          strokeLinecap={lineCap}
          strokeLinejoin="round"
          opacity={0.9}
        />
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={coreColor}
        strokeWidth={r * 2}
        strokeLinecap={lineCap}
        strokeLinejoin="round"
      />
      {highlightStrength > 0 ? (
        <path
          d={d}
          fill="none"
          stroke={hiColor}
          strokeWidth={r * 0.72}
          strokeLinecap={lineCap}
          strokeLinejoin="round"
          opacity={0.75 * highlightStrength}
          transform={`translate(${-hiOffset} ${-hiOffset})`}
        />
      ) : null}
    </g>
  );
};
