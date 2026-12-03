import React from 'react';
import { clamp, easeOutCubic } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface EditorialBlockProps {
  eyebrow?: string;
  title: string;
  accentColor?: string;
  metric?: { value: React.ReactNode; label: string };
  bullets?: React.ReactNode[];
  progress?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export type EditorialCardProps = EditorialBlockProps;

/**
 * Nature Reviews / Vox 无框编辑排版块（反 AI 味卡片去壳）：
 * - 零白底圆角盒、零投影、零厚重顶盖
 * - 仅以 2px 左侧垂直语义细线 + 精致眉标 + 宽松行距直接落于 #FAF9F6 暖白纸面
 */
export const EditorialBlock: React.FC<EditorialBlockProps> = ({
  eyebrow,
  title,
  accentColor = PSYCH_C.navy,
  metric,
  bullets,
  progress = 1,
  children,
  style,
}) => {
  const p = easeOutCubic(clamp(progress, 0, 1));
  if (p <= 0.01) return null;

  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${((1 - p) * 12).toFixed(1)}px)`,
        borderLeft: `2px solid ${accentColor}`,
        padding: '4px 0 4px 22px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 18 }}>
        <div style={{ minWidth: 0 }}>
          {eyebrow ? (
            <div
              style={{
                fontFamily: PSYCH_FONT.mono,
                fontSize: 12.5,
                fontWeight: 700,
                letterSpacing: '0.11em',
                color: accentColor,
                textTransform: 'uppercase',
                marginBottom: 5,
              }}
            >
              {eyebrow}
            </div>
          ) : null}
          <div
            style={{
              fontFamily: PSYCH_FONT.serif,
              fontSize: 23,
              fontWeight: 800,
              color: PSYCH_C.ink,
              lineHeight: 1.28,
            }}
          >
            {title}
          </div>
        </div>
        {metric ? (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div
              style={{
                fontFamily: PSYCH_FONT.mono,
                fontSize: 30,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: accentColor,
                lineHeight: 1.05,
              }}
            >
              {metric.value}
            </div>
            <div style={{ fontFamily: PSYCH_FONT.cn, fontSize: 13, color: PSYCH_C.muted, marginTop: 3 }}>
              {metric.label}
            </div>
          </div>
        ) : null}
      </div>

      {bullets && bullets.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 2 }}>
          {bullets.map((b, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                fontSize: 19,
                lineHeight: 1.66,
                color: PSYCH_C.ink,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 1.8,
                  backgroundColor: accentColor,
                  marginTop: 15,
                  flexShrink: 0,
                  opacity: 0.85,
                }}
              />
              <span>{b}</span>
            </div>
          ))}
        </div>
      ) : null}

      {children}
    </div>
  );
};

/** 向后兼容别名：保留旧名避免既有剧集断链 */
export const EditorialCard = EditorialBlock;
