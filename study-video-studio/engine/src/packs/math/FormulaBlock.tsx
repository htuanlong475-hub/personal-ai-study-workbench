import React from 'react';
import katex from 'katex';
import { clamp } from '../../lib/anim';
import { easeEO } from '../../motion';
import { MATH_C, MATH_FONT } from './theme';

export interface FormulaLine {
  latex: string;
  label?: string;
  caption?: string;
  accent?: string;
  /** 0..1 显隐与高亮权重，默认 1 */
  reveal?: number;
  active?: boolean;
}

export interface FormulaLegendItem {
  symbol: string;
  meaning: string;
  color: string;
}

export interface FormulaBlockProps {
  title?: string;
  lines: FormulaLine[];
  legend?: FormulaLegendItem[];
  fontSize?: number;
  compact?: boolean;
  /** 'frameless'（默认，纯虚空悬浮）或 'accent'（左侧 2px 极细垂线） */
  variant?: 'frameless' | 'accent';
  style?: React.CSSProperties;
}

/**
 * 3Blue1Brown 无边框 KaTeX 数学公式直铺组件：
 * - 彻底剥离三层嵌套圆角卡片与胶囊标签，公式直接悬浮在暗色虚空上
 * - 通过光学字号对比、焦点明暗衰减与极细 2px 侧线/底线引导视线
 */
export const FormulaBlock: React.FC<FormulaBlockProps> = ({
  title,
  lines,
  legend,
  fontSize = 36,
  compact = false,
  variant = 'frameless',
  style,
}) => {
  const hasActiveLine = lines.some((l) => l.active);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 18 : 26,
        padding: compact ? '6px 4px' : '10px 6px',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            fontFamily: MATH_FONT.cn,
            fontSize: 16,
            fontWeight: 600,
            color: MATH_C.muted,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span
            style={{
              width: 14,
              height: 1.5,
              backgroundColor: MATH_C.cyan,
              display: 'inline-block',
              opacity: 0.85,
            }}
          />
          {title}
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 18 : 28 }}>
        {lines.map((line, idx) => {
          const rev = easeEO(clamp(line.reveal ?? 1, 0, 1));
          if (rev <= 0.01) return null;
          const html = katex.renderToString(line.latex, {
            displayMode: true,
            throwOnError: false,
            trust: true,
            strict: false,
          });
          const acc = line.accent || MATH_C.cyan;
          const isActive = line.active ?? false;
          const focusOpacity = hasActiveLine ? (isActive ? 1 : 0.34) : 1;

          return (
            <div
              key={idx}
              style={{
                opacity: rev * focusOpacity,
                transform: `translateY(${((1 - rev) * 8).toFixed(1)}px)`,
                paddingLeft: variant === 'accent' ? 18 : 0,
                borderLeft:
                  variant === 'accent'
                    ? `2px solid ${isActive || !hasActiveLine ? acc : 'rgba(148, 163, 184, 0.22)'}`
                    : undefined,
                position: 'relative',
              }}
            >
              {line.label ? (
                <div
                  style={{
                    fontFamily: MATH_FONT.cn,
                    fontSize: 15,
                    fontWeight: 600,
                    color: acc,
                    letterSpacing: '0.03em',
                    marginBottom: 6,
                    opacity: 0.92,
                  }}
                >
                  {line.label}
                </div>
              ) : null}

              <div
                style={{
                  fontSize,
                  color: MATH_C.text,
                  lineHeight: 1.3,
                  filter: isActive ? `drop-shadow(0 0 18px rgba(56, 189, 248, 0.16))` : undefined,
                }}
                dangerouslySetInnerHTML={{ __html: html }}
              />

              {/* 极简高亮底线指示（替代边框盒子） */}
              {isActive ? (
                <div
                  style={{
                    marginTop: 6,
                    height: 1.5,
                    width: `${(rev * 100).toFixed(1)}%`,
                    maxWidth: 260,
                    background: `linear-gradient(90deg, ${acc}, transparent)`,
                    opacity: 0.78,
                  }}
                />
              ) : null}

              {line.caption ? (
                <div
                  style={{
                    fontFamily: MATH_FONT.cn,
                    fontSize: 16.5,
                    color: MATH_C.muted,
                    marginTop: 8,
                    lineHeight: 1.5,
                  }}
                >
                  {line.caption}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {legend && legend.length > 0 ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px 26px',
            paddingTop: 14,
            borderTop: `1px solid ${MATH_C.hairline}`,
          }}
        >
          {legend.map((item, i) => (
            <div
              key={i}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 15,
                fontFamily: MATH_FONT.cn,
                color: MATH_C.muted,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 99,
                  backgroundColor: item.color,
                  display: 'inline-block',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: MATH_FONT.mono,
                  fontWeight: 700,
                  color: item.color,
                  fontSize: 15,
                }}
              >
                {item.symbol}
              </span>
              <span>{item.meaning}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export interface TexMorphProps {
  /** 起始 LaTeX 表达式 */
  from: string;
  /** 目标 LaTeX 表达式 */
  to: string;
  /** 归一化变形进度 u ∈ [0, 1] */
  u: number;
  /** 跨式保持不变的核心符号提示（纯排版微标，无胶囊） */
  sharedTerms?: string[];
  /** 变形过程简短说明 */
  bridgeLabel?: string;
  fontSize?: number;
  color?: string;
  accentColor?: string;
  align?: 'left' | 'center';
  style?: React.CSSProperties;
}

/**
 * 轻量级无边框公式变形器（致敬 Manim TransformMatchingTex）：
 * - 在同一基线网格内对两个 KaTeX 表达式进行平滑跨式渐变与位移衔接
 * - 零外框、零圆角底板，高亮保持共享项与新引入项
 */
export const TexMorph: React.FC<TexMorphProps> = ({
  from,
  to,
  u,
  sharedTerms,
  bridgeLabel,
  fontSize = 38,
  color = MATH_C.text,
  accentColor = MATH_C.cyan,
  align = 'left',
  style,
}) => {
  const clampedU = clamp(u, 0, 1);
  const morphU = easeEO(clamp((clampedU - 0.16) / 0.64, 0, 1));
  const settleU = easeEO(clamp((clampedU - 0.72) / 0.28, 0, 1));

  const fromHtml = React.useMemo(
    () =>
      katex.renderToString(from, {
        displayMode: true,
        throwOnError: false,
        trust: true,
        strict: false,
      }),
    [from],
  );

  const toHtml = React.useMemo(
    () =>
      katex.renderToString(to, {
        displayMode: true,
        throwOnError: false,
        trust: true,
        strict: false,
      }),
    [to],
  );

  const fromOp = clamp(1 - morphU * 1.15, 0, 1);
  const toOp = clamp((morphU - 0.08) / 0.92, 0, 1);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        gap: 12,
        ...style,
      }}
    >
      <div
        style={{
          display: 'grid',
          alignItems: 'center',
          justifyItems: align === 'center' ? 'center' : 'start',
          width: '100%',
        }}
      >
        <div
          style={{
            gridArea: '1 / 1',
            fontSize,
            color,
            lineHeight: 1.3,
            opacity: fromOp,
            transform: `translateY(${(-morphU * 14).toFixed(1)}px) scale(${(1 - morphU * 0.04).toFixed(4)})`,
            filter: morphU > 0.02 ? `blur(${(morphU * 2.5).toFixed(2)}px)` : undefined,
          }}
          dangerouslySetInnerHTML={{ __html: fromHtml }}
        />

        <div
          style={{
            gridArea: '1 / 1',
            fontSize,
            color,
            lineHeight: 1.3,
            opacity: toOp,
            transform: `translateY(${((1 - morphU) * 14).toFixed(1)}px) scale(${(0.96 + morphU * 0.04).toFixed(4)})`,
            filter: morphU < 0.98 ? `blur(${((1 - morphU) * 2.5).toFixed(2)}px)` : undefined,
          }}
          dangerouslySetInnerHTML={{ __html: toHtml }}
        />
      </div>

      {/* 动态粉笔扫过底线 */}
      <div
        style={{
          width: '100%',
          maxWidth: 320,
          height: 1.5,
          background: `linear-gradient(90deg, ${accentColor}, transparent)`,
          transform: `scaleX(${Math.max(0.001, settleU).toFixed(4)})`,
          transformOrigin: align === 'center' ? 'center' : 'left',
          opacity: settleU * 0.8,
        }}
      />

      {(bridgeLabel || (sharedTerms && sharedTerms.length > 0)) ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px 18px',
            fontSize: 15,
            fontFamily: MATH_FONT.cn,
            color: MATH_C.muted,
          }}
        >
          {bridgeLabel ? <span>{bridgeLabel}</span> : null}
          {sharedTerms && sharedTerms.length > 0 ? (
            <span
              style={{
                fontFamily: MATH_FONT.mono,
                fontSize: 14,
                color: accentColor,
                opacity: 0.88,
              }}
            >
              保留项: {sharedTerms.join(' · ')}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
