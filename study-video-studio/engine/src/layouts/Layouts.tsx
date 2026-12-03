import React from 'react';
import { FONT_CN, FONT_MONO } from '../theme';
import { useStageTheme } from '../stage/ThemeTokenContext';

export type LayoutThemeMode = 'dark' | 'editorial' | 'bauhaus';

export interface LayoutPalette {
  text: string;
  muted: string;
  accent: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  hairline: string;
}

export const LAYOUT_PALETTES: Record<LayoutThemeMode, LayoutPalette> = {
  dark: {
    text: '#F1F5F9',
    muted: '#94A3B8',
    accent: '#38BDF8',
    surface: 'rgba(18, 24, 38, 0.48)',
    surfaceAlt: 'rgba(30, 41, 59, 0.35)',
    border: 'rgba(148, 163, 184, 0.16)',
    hairline: 'rgba(148, 163, 184, 0.14)',
  },
  editorial: {
    text: '#1C2430',
    muted: '#5A6577',
    accent: '#1E3A5F',
    surface: 'rgba(255, 255, 255, 0.52)',
    surfaceAlt: 'rgba(243, 239, 230, 0.6)',
    border: 'rgba(28, 36, 48, 0.12)',
    hairline: 'rgba(28, 36, 48, 0.10)',
  },
  bauhaus: {
    text: '#111111',
    muted: '#4A463E',
    accent: '#1E4FA3',
    surface: 'rgba(241, 233, 218, 0.55)',
    surfaceAlt: 'rgba(230, 220, 201, 0.65)',
    border: 'rgba(17, 17, 17, 0.18)',
    hairline: 'rgba(17, 17, 17, 0.14)',
  },
};

function useResolvedPalette(mode?: LayoutThemeMode): { pal: LayoutPalette; activeMode: LayoutThemeMode } {
  const theme = useStageTheme();
  const activeMode = mode ?? theme.mode ?? 'dark';
  return { pal: LAYOUT_PALETTES[activeMode], activeMode };
}

export interface StageHeaderProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  mode?: LayoutThemeMode;
  accentColor?: string;
  rightBadge?: React.ReactNode;
}

export const StageHeader: React.FC<StageHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  mode = 'dark',
  accentColor,
  rightBadge,
}) => {
  if (!eyebrow && !title && !rightBadge) return null;
  const { pal } = useResolvedPalette(mode);
  const acc = accentColor || pal.accent;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 32,
        marginBottom: 24,
        paddingBottom: 14,
        borderBottom: `1px solid ${pal.hairline}`,
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {eyebrow ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: acc,
            }}
          >
            <span
              style={{
                width: 20,
                height: 2,
                backgroundColor: acc,
                display: 'inline-block',
              }}
            />
            {eyebrow}
          </div>
        ) : null}
        {title ? (
          <div
            style={{
              fontFamily: FONT_CN,
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.15,
              color: pal.text,
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </div>
        ) : null}
        {subtitle ? (
          <div
            style={{
              fontFamily: FONT_CN,
              fontSize: 19,
              fontWeight: 500,
              color: pal.muted,
              lineHeight: 1.38,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
      {rightBadge ? <div style={{ flexShrink: 0 }}>{rightBadge}</div> : null}
    </div>
  );
};

/** 内部统一安全视口：严格避开底部 140px 字幕带，保证四边呼吸留白 */
export const SafeFrame: React.FC<{
  children: React.ReactNode;
  paddingTop?: number;
  paddingX?: number;
  paddingBottom?: number;
}> = ({ children, paddingTop = 46, paddingX = 76, paddingBottom = 154 }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      padding: `${paddingTop}px ${paddingX}px ${paddingBottom}px`,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}
  >
    {children}
  </div>
);

/** 1. HeroStage：无框开放式主角画布 + 可选眉标与底部注脚 */
export const HeroStage: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  accentColor?: string;
  rightBadge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ mode = 'dark', eyebrow, title, subtitle, accentColor, rightBadge, footer, children }) => {
  const { pal } = useResolvedPalette(mode);
  return (
    <SafeFrame>
      <StageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        mode={mode}
        accentColor={accentColor}
        rightBadge={rightBadge}
      />
      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </div>
      {footer ? (
        <div
          style={{
            marginTop: 16,
            paddingTop: 12,
            borderTop: `1px solid ${pal.hairline}`,
            flexShrink: 0,
          }}
        >
          {footer}
        </div>
      ) : null}
    </SafeFrame>
  );
};

/** 2. SplitFormulaVisual：左公式/要点（默认 42%）+ 右动态几何/机制（58%） */
export const SplitFormulaVisual: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  accentColor?: string;
  rightBadge?: React.ReactNode;
  leftRatio?: number;
  gap?: number;
  left: React.ReactNode;
  right: React.ReactNode;
}> = ({
  mode = 'dark',
  eyebrow,
  title,
  accentColor,
  rightBadge,
  leftRatio = 0.42,
  gap = 40,
  left,
  right,
}) => {
  const { pal } = useResolvedPalette(mode);
  return (
    <SafeFrame>
      <StageHeader
        eyebrow={eyebrow}
        title={title}
        mode={mode}
        accentColor={accentColor}
        rightBadge={rightBadge}
      />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap, alignItems: 'stretch' }}>
        <div
          style={{
            flex: `0 0 calc(${(leftRatio * 100).toFixed(1)}% - ${gap / 2}px)`,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            borderRight: `1px solid ${pal.hairline}`,
            paddingRight: gap * 0.5,
            boxSizing: 'border-box',
          }}
        >
          {left}
        </div>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {right}
        </div>
      </div>
    </SafeFrame>
  );
};

/** 3. CompareDual：无边框瑞士刊物双栏对比（仅细线 + 左侧/顶部 2px 语义强调线 + 大字阶对比） */
export const CompareDual: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  accentColor?: string;
  leftTitle: string;
  leftTag?: string;
  leftColor: string;
  rightTitle: string;
  rightTag?: string;
  rightColor: string;
  left: React.ReactNode;
  right: React.ReactNode;
  bottomBanner?: React.ReactNode;
}> = ({
  mode = 'dark',
  eyebrow,
  title,
  accentColor,
  leftTitle,
  leftTag,
  leftColor,
  rightTitle,
  rightTag,
  rightColor,
  left,
  right,
  bottomBanner,
}) => {
  const { pal } = useResolvedPalette(mode);
  const renderCol = (
    colTitle: string,
    colTag: string | undefined,
    color: string,
    body: React.ReactNode,
  ) => (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        borderTop: `2px solid ${color}`,
        borderLeft: `2px solid ${color}`,
        borderBottom: `1px solid ${pal.hairline}`,
        padding: '20px 28px 22px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 16,
          paddingBottom: 14,
          marginBottom: 16,
          borderBottom: `1px solid ${pal.hairline}`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_CN,
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: '-0.015em',
            color: pal.text,
          }}
        >
          {colTitle}
        </div>
        {colTag ? (
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color,
              borderBottom: `1.5px solid ${color}`,
              paddingBottom: 2,
              flexShrink: 0,
            }}
          >
            {colTag}
          </div>
        ) : null}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {body}
      </div>
    </div>
  );

  return (
    <SafeFrame>
      <StageHeader eyebrow={eyebrow} title={title} mode={mode} accentColor={accentColor} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 40, alignItems: 'stretch' }}>
        {renderCol(leftTitle, leftTag, leftColor, left)}
        {renderCol(rightTitle, rightTag, rightColor, right)}
      </div>
      {bottomBanner ? (
        <div
          style={{
            marginTop: 18,
            paddingTop: 12,
            borderTop: `1px solid ${pal.hairline}`,
            flexShrink: 0,
          }}
        >
          {bottomBanner}
        </div>
      ) : null}
    </SafeFrame>
  );
};

/** 4. StageAndStrip：上 70% 开放主画布 + 1px 细线分隔 + 下 30% 横向流程条/实验范式轴 */
export const StageAndStrip: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  accentColor?: string;
  rightBadge?: React.ReactNode;
  stripHeight?: number;
  stage: React.ReactNode;
  strip: React.ReactNode;
}> = ({ mode = 'dark', eyebrow, title, accentColor, rightBadge, stripHeight = 200, stage, strip }) => {
  const { pal } = useResolvedPalette(mode);
  return (
    <SafeFrame>
      <StageHeader
        eyebrow={eyebrow}
        title={title}
        mode={mode}
        accentColor={accentColor}
        rightBadge={rightBadge}
      />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {stage}
        </div>
        <div
          style={{
            height: stripHeight,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            paddingTop: 16,
            borderTop: `1px solid ${pal.hairline}`,
            boxSizing: 'border-box',
          }}
        >
          {strip}
        </div>
      </div>
    </SafeFrame>
  );
};

/** 5. GridShowcase：无框瑞士网格展陈（大留白 + 顶部细线分隔，零圆角卡片壳） */
export const GridShowcase: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  accentColor?: string;
  columns?: 2 | 3;
  gap?: number;
  children: React.ReactNode;
}> = ({ mode = 'dark', eyebrow, title, accentColor, columns = 3, gap = 36, children }) => {
  const { pal } = useResolvedPalette(mode);
  const items = React.Children.toArray(children);

  return (
    <SafeFrame>
      <StageHeader eyebrow={eyebrow} title={title} mode={mode} accentColor={accentColor} />
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gap,
          alignItems: 'stretch',
        }}
      >
        {items.map((child, idx) => (
          <div
            key={idx}
            style={{
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              borderTop: `1px solid ${pal.hairline}`,
              borderLeft: idx % columns === 0 ? `2px solid ${accentColor || pal.accent}` : `1px solid ${pal.hairline}`,
              padding: '18px 20px',
              boxSizing: 'border-box',
            }}
          >
            {child}
          </div>
        ))}
      </div>
    </SafeFrame>
  );
};

/** 6. OverviewZoom：左上角无框细线缩略定位窗 + 主区域局部放大推演 */
export const OverviewZoom: React.FC<{
  mode?: LayoutThemeMode;
  eyebrow?: string;
  title?: string;
  accentColor?: string;
  insetLabel?: string;
  insetWidth?: number;
  insetHeight?: number;
  inset: React.ReactNode;
  main: React.ReactNode;
}> = ({
  mode = 'dark',
  eyebrow,
  title,
  accentColor,
  insetLabel,
  insetWidth = 360,
  insetHeight = 220,
  inset,
  main,
}) => {
  const { pal } = useResolvedPalette(mode);
  const acc = accentColor || pal.accent;
  return (
    <SafeFrame>
      <StageHeader eyebrow={eyebrow} title={title} mode={mode} accentColor={accentColor} />
      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {main}
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            width: insetWidth,
            height: insetHeight,
            backgroundColor: pal.surface,
            border: `1px solid ${pal.hairline}`,
            borderLeft: `2px solid ${acc}`,
            padding: 12,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {insetLabel ? (
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: acc,
                marginBottom: 6,
              }}
            >
              {insetLabel}
            </div>
          ) : null}
          <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {inset}
          </div>
        </div>
      </div>
    </SafeFrame>
  );
};
