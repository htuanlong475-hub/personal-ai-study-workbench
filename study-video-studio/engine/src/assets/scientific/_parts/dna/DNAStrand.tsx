import React from 'react';
import type { Vec3 } from '../../../../lib/geometry';
import { project } from '../../../../lib/geometry';
import { darken, lighten } from '../../../../lib/color';
import { DNABackbone } from './DNABackbone';

export interface DNAStrandProps {
  /** 单条链的中心线（三维） */
  points: Vec3[];
  color: string;
  thickness?: number;
  opacity?: number;
  showBackbone?: boolean;
  /** 是否在骨架上绘制糖-磷酸单元（小圆环） */
  showNucleotides?: boolean;
  /** 每隔几个采样点画一个单元 */
  nucleotideEvery?: number;
  nucleotideRadius?: number;
  /** 0..1，用于高亮时提亮整条链 */
  emphasis?: number;
  segments?: number;
}

/**
 * 一条 DNA 链 = 糖-磷酸骨架（+ 可选的糖-磷酸单元）。
 * 与碱基解耦，可以单独用于“只画骨架”的对比镜头。
 */
export const DNAStrand: React.FC<DNAStrandProps> = ({
  points,
  color,
  thickness,
  opacity = 1,
  showBackbone = true,
  showNucleotides = false,
  nucleotideEvery = 4,
  nucleotideRadius,
  emphasis = 0,
  segments = 4,
}) => {
  if (points.length < 2) return null;

  const tone = emphasis > 0 ? lighten(color, 0.22 * emphasis) : color;
  const r = thickness ?? (() => {
    let span = 0;
    for (let i = 1; i < points.length; i += 1) {
      span += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    return Math.max(1, span / 90);
  })();
  const nodeR = nucleotideRadius ?? r * 1.05;
  const step = Math.max(1, Math.round(nucleotideEvery));

  return (
    <g opacity={opacity}>
      {showBackbone ? (
        <DNABackbone
          points={points}
          color={tone}
          thickness={r}
          segments={segments}
          highlightStrength={0.5 + emphasis * 0.3}
        />
      ) : null}
      {showNucleotides
        ? points
            .filter((_, i) => i % step === 0)
            .map((p, i) => {
              const c = project(p);
              const depth = (p.z + 1) / 2;
              return (
                <circle
                  key={i}
                  cx={c.x}
                  cy={c.y}
                  r={nodeR}
                  fill={lighten(tone, 0.3)}
                  stroke={darken(tone, 0.45)}
                  strokeWidth={Math.max(0.6, r * 0.16)}
                  opacity={0.85 + 0.15 * depth}
                />
              );
            })
        : null}
    </g>
  );
};
