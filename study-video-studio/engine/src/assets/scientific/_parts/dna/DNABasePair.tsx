import { C } from '../../../../theme';
import React from 'react';
import type { Vec2 } from '../../../../lib/geometry';
import { pointsToPath, sub2 } from '../../../../lib/geometry';
import { darken } from '../../../../lib/color';
import type { BaseColorMap, BaseLetter } from './dna.types';
import { baseInset, baseLength, baseWidth, createBaseShape } from './dna.geometry';
import { DNABase } from './DNABase';

export interface DNABasePairProps {
  /** A 侧糖-磷酸骨架点（屏幕坐标） */
  a: Vec2;
  /** B 侧糖-磷酸骨架点（屏幕坐标） */
  b: Vec2;
  /** 环宽方向的屏幕投影；缺省时按 tilt 自动推导 */
  w?: Vec2;
  /** 碱基环平面倾角（弧度），默认 0.35 */
  tilt?: number;
  letters?: [BaseLetter, BaseLetter];
  colors: BaseColorMap;
  showHydrogenBonds?: boolean;
  bondColor?: string;
  strokeWidth?: number;
  opacity?: number;
  /** 高亮：0 = 原色，1 = 提示 */
  emphasis?: number;
}

/**
 * 一对互补碱基 + 氢键。
 * A-T 画两条氢键，G-C 画三条 —— 这是判别配对关系的关键视觉信息。
 * 输入是两个骨架点的屏幕坐标，环宽方向由 u 与 tilt 推导，因此可以脱离 DNAHelix 单独摆放。
 */
export const DNABasePair: React.FC<DNABasePairProps> = ({
  a,
  b,
  w,
  tilt = 0.35,
  letters = ['A', 'T'],
  colors,
  showHydrogenBonds = true,
  bondColor = C.ink,
  strokeWidth = 1.6,
  opacity = 1,
  emphasis = 0,
}) => {
  const delta = sub2(a, b);
  const span = Math.hypot(delta.x, delta.y);
  if (span < 1e-6) return null;

  const u: Vec2 = { x: delta.x / span, y: delta.y / span };
  // 屏幕内与 u 垂直的方向，再乘 sin(tilt) 表现“环面被压扁”
  const perp: Vec2 = { x: -u.y, y: u.x };
  const widthDir: Vec2 = w ?? { x: perp.x * Math.sin(tilt), y: perp.y * Math.sin(tilt) };

  const [letterA, letterB] = letters;
  const shapeA = createBaseShape(letterA, span);
  const shapeB = createBaseShape(letterB, span);
  const inset = baseInset(span);

  const place = (shape: Vec2[], origin: Vec2, dir: 1 | -1): Vec2[] =>
    shape.map((p) => ({
      x: origin.x + u.x * p.x * dir + widthDir.x * p.y,
      y: origin.y + u.y * p.x * dir + widthDir.y * p.y,
    }));

  const originA: Vec2 = { x: a.x - u.x * inset, y: a.y - u.y * inset };
  const originB: Vec2 = { x: b.x + u.x * inset, y: b.y + u.y * inset };

  const lenA = baseLength(letterA, span);
  const gapA = -(inset + lenA);
  const gapB = -span + inset + baseLength(letterB, span);
  const gapStart = Math.min(gapA, gapB) + 1.2;
  const gapEnd = Math.max(gapA, gapB) - 1.2;
  const bondCount = letterA === 'A' || letterA === 'T' ? 2 : 3;
  const hw = Math.min(baseWidth(letterA, span), baseWidth(letterB, span)) / 2;

  const bondLines: [Vec2, Vec2][] = [];
  if (showHydrogenBonds) {
    for (let k = 0; k < bondCount; k += 1) {
      const spread = bondCount === 2 ? 0.42 : 0.5;
      const off = (k / (bondCount - 1) - 0.5) * 2 * hw * spread;
      bondLines.push([
        {
          x: a.x + u.x * gapStart + widthDir.x * off,
          y: a.y + u.y * gapStart + widthDir.y * off,
        },
        {
          x: a.x + u.x * gapEnd + widthDir.x * off,
          y: a.y + u.y * gapEnd + widthDir.y * off,
        },
      ]);
    }
  }

  return (
    <g opacity={opacity}>
      <DNABase
        points={place(shapeA.outline, originA, -1)}
        innerEdge={
          shapeA.innerEdge ? (place(shapeA.innerEdge, originA, -1) as [Vec2, Vec2]) : undefined
        }
        fill={colors[letterA]}
        strokeWidth={strokeWidth}
        emphasis={emphasis}
      />
      <DNABase
        points={place(shapeB.outline, originB, 1)}
        innerEdge={shapeB.innerEdge ? (place(shapeB.innerEdge, originB, 1) as [Vec2, Vec2]) : undefined}
        fill={colors[letterB]}
        strokeWidth={strokeWidth}
        emphasis={emphasis}
      />
      {bondLines.length > 0 ? (
        <g stroke={darken(bondColor, 0.15)} strokeWidth={Math.max(1, span * 0.012)} fill="none">
          {bondLines.map((line, i) => (
            <path
              key={i}
              d={pointsToPath(line)}
              strokeDasharray={`${Math.max(1.5, span * 0.035)} ${Math.max(1.5, span * 0.028)}`}
              strokeLinecap="round"
            />
          ))}
        </g>
      ) : null}
    </g>
  );
};
