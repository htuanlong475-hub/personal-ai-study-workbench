import React from 'react';
import { clamp, prog } from '../../lib/anim';
import { useStageTheme } from '../../stage/ThemeTokenContext';
import { easeEO } from '../curves';

export interface SplitMaskTextProps {
  text: string;
  u: number;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  fontFamily?: string;
  lineHeight?: number;
  letterSpacing?: string | number;
  align?: 'left' | 'center' | 'right';
  style?: React.CSSProperties;
}

/**
 * Editorial masked vertical slit reveal split by line (`\n`) using `easeEO`.
 */
export const SplitMaskText: React.FC<SplitMaskTextProps> = ({
  text,
  u,
  fontSize = 48,
  fontWeight = 800,
  color,
  fontFamily,
  lineHeight = 1.18,
  letterSpacing = '-0.015em',
  align = 'left',
  style,
}) => {
  const theme = useStageTheme();
  const lines = text.split('\n');
  const count = lines.length;
  const p = clamp(u);
  const stagger = count > 1 ? Math.min(0.42, 0.14 * (count - 1)) : 0;
  const span = 1 - stagger;
  const step = count > 1 ? stagger / (count - 1) : 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems:
          align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        textAlign: align,
        fontFamily: fontFamily ?? theme.fontHeading,
        fontSize,
        fontWeight,
        lineHeight,
        letterSpacing,
        color: color ?? theme.ink,
        ...style,
      }}
    >
      {lines.map((line, i) => {
        const local = easeEO(prog(p, i * step, i * step + span));
        const translateY = (1 - local) * 112;
        const opacity = clamp(local * 2.2, 0, 1);

        return (
          <div
            key={i}
            style={{
              overflow: 'hidden',
              paddingBottom: '0.06em',
              marginBottom: i < count - 1 ? '0.04em' : 0,
            }}
          >
            <div
              style={{
                transform: `translateY(${translateY.toFixed(2)}%)`,
                opacity,
                willChange: 'transform, opacity',
              }}
            >
              {line || '\u00A0'}
            </div>
          </div>
        );
      })}
    </div>
  );
};
