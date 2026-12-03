import React from 'react';
import { clamp, easeInOutQuad } from '../lib/anim';
import { rgba } from '../lib/color';
import { useStageTheme, type StageThemeMode } from './ThemeTokenContext';

export interface LightLeakOverlayProps {
  /** Normalized progress u ∈ [0, 1]. Does NOT alter shot duration. */
  u: number;
  color?: string;
  secondaryColor?: string;
  intensity?: number;
  mode?: StageThemeMode;
  style?: React.CSSProperties;
}

/**
 * Warm optical gradient sweep driven deterministically by `u ∈ [0, 1]`.
 * Pure visual overlay — never changes shot beats or frame count.
 */
export const LightLeakOverlay: React.FC<LightLeakOverlayProps> = ({
  u,
  color,
  secondaryColor,
  intensity = 0.22,
  mode,
  style,
}) => {
  const theme = useStageTheme();
  const activeMode = mode ?? theme.mode;
  const t = clamp(u, 0, 1);
  if (t <= 0.002 || t >= 0.998) return null;

  const sweep = easeInOutQuad(t);
  const envelope = Math.sin(Math.PI * t);
  const isDark = activeMode === 'dark';

  const primary = color ?? (isDark ? '#F59E0B' : '#F2B705');
  const secondary = secondaryColor ?? (isDark ? '#38BDF8' : '#E07A5F');
  const peakAlpha = clamp(intensity, 0, 0.5) * envelope * (isDark ? 1 : 0.48);

  const cx = -15 + sweep * 130;
  const cy = 18 + Math.sin(sweep * Math.PI) * 24;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        mixBlendMode: isDark ? 'screen' : 'soft-light',
        background: [
          `radial-gradient(62% 52% at ${cx.toFixed(2)}% ${cy.toFixed(2)}%, ${rgba(primary, peakAlpha)} 0%, ${rgba(primary, 0)} 72%)`,
          `radial-gradient(48% 44% at ${(110 - sweep * 95).toFixed(2)}% ${(78 - sweep * 30).toFixed(2)}%, ${rgba(secondary, peakAlpha * 0.65)} 0%, ${rgba(secondary, 0)} 70%)`,
        ].join(', '),
        zIndex: 35,
        ...style,
      }}
    />
  );
};
