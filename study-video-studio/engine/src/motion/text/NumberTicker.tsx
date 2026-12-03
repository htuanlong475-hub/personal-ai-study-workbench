import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { useStageTheme } from '../../stage/ThemeTokenContext';
import { easeEO } from '../curves';

export interface NumberTickerProps {
  from?: number;
  to: number;
  u: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  style?: React.CSSProperties;
}

/**
 * Deterministic tabular-nums counter using `easeEO` deceleration.
 */
export const NumberTicker: React.FC<NumberTickerProps> = ({
  from = 0,
  to,
  u,
  decimals = 0,
  prefix = '',
  suffix = '',
  fontSize = 52,
  color,
  fontWeight = 800,
  style,
}) => {
  const theme = useStageTheme();
  const eased = easeEO(clamp(u));
  const value = lerp(from, to, eased);
  const formatted = value.toFixed(Math.max(0, decimals));

  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: theme.fontMono,
        fontVariantNumeric: 'tabular-nums',
        fontSize,
        fontWeight,
        color: color ?? theme.ink,
        lineHeight: 1.05,
        letterSpacing: '-0.02em',
        ...style,
      }}
    >
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
