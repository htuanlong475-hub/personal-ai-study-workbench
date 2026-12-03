import React from 'react';
import { clamp } from '../../lib/anim';
import { rgba } from '../../lib/color';
import { useStageTheme } from '../../stage/ThemeTokenContext';
import { easeEO } from '../curves';

export interface RoughAnnotationProps {
  type: 'highlight' | 'circle' | 'underline' | 'bracket';
  u: number;
  color?: string;
  strokeWidth?: number;
  padding?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const PATHS: Record<RoughAnnotationProps['type'], string[]> = {
  highlight: ['M 2 54 Q 48 47 98 52'],
  circle: [
    'M 50 6 C 86 4 98 28 96 52 C 94 82 68 96 44 95 C 12 94 3 72 5 46 C 7 18 32 7 62 9',
  ],
  underline: ['M 2 92 Q 36 88 68 93 T 98 90'],
  bracket: ['M 12 8 L 3 10 L 3 90 L 12 92', 'M 88 8 L 97 10 L 97 90 L 88 92'],
};

/**
 * Deterministic organic hand-drawn SVG annotation overlay driven purely by `u ∈ [0, 1]`.
 */
export const RoughAnnotation: React.FC<RoughAnnotationProps> = ({
  type,
  u,
  color,
  strokeWidth,
  padding = 6,
  children,
  style,
}) => {
  const theme = useStageTheme();
  const isDark = theme.mode === 'dark';
  const eased = easeEO(clamp(u));
  const resolvedColor =
    color ?? (type === 'highlight' ? rgba(theme.accent2, isDark ? 0.34 : 0.38) : theme.accent2);
  const resolvedStrokeWidth = strokeWidth ?? (type === 'highlight' ? 18 : 2.8);
  const blendMode: React.CSSProperties['mixBlendMode'] = isDark ? 'screen' : 'multiply';
  const paths = PATHS[type];

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        ...style,
      }}
    >
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
      {eased > 0.002 && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            left: -padding,
            top: -padding,
            width: `calc(100% + ${padding * 2}px)`,
            height: `calc(100% + ${padding * 2}px)`,
            pointerEvents: 'none',
            overflow: 'visible',
            mixBlendMode: blendMode,
            zIndex: type === 'highlight' ? 0 : 2,
          }}
        >
          {paths.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={resolvedColor}
              strokeWidth={resolvedStrokeWidth}
              strokeLinecap="butt"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              strokeDasharray="1 1.02"
              strokeDashoffset={(1 - eased).toFixed(4)}
            />
          ))}
        </svg>
      )}
    </span>
  );
};
