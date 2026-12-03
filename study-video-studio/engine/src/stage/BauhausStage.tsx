import React, { useId } from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { C, FONT_CN, H, W } from '../theme';
import { clamp, easeOutQuad, px } from '../lib/anim';
import { rgba } from '../lib/color';
import { StageGrain } from './StageGrain';
import { StageThemeProvider } from './ThemeTokenContext';
import { useElasticTimeline, type ElasticTimelineSpec } from './elasticTimeline';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderSubtitleTokens(text: string, emphasisWords?: string[]): React.ReactNode {
  if (!emphasisWords || emphasisWords.length === 0) return text;
  const cleaned = emphasisWords.map((w) => w.trim()).filter(Boolean);
  if (cleaned.length === 0) return text;
  const sorted = [...cleaned].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'g');
  const parts = text.split(re);
  const set = new Set(cleaned);
  return parts.map((part, idx) =>
    set.has(part) ? (
      <span
        key={idx}
        style={{
          color: C.red,
          fontWeight: 800,
          textDecoration: 'underline',
          textDecorationColor: C.red,
          textDecorationThickness: 3,
          textUnderlineOffset: '5px',
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export interface BauhausStageProps {
  timeline: ElasticTimelineSpec;
  /** 可选覆盖音频文件路径（相对于 public/）；默认在 timeline.hasAudioTrack 为 true 时加载 audio/<epId>_mix_48k.wav */
  audioSrc?: string;
  /** 是否在首镜 S01 顶部克制展示片名条 */
  showOpeningHeader?: boolean;
  /** 是否叠加极轻微的纸张颗粒质感（默认 true，opacity=0.03） */
  showGrain?: boolean;
  /** 是否显示底部单行字幕带（默认 true） */
  showSubtitle?: boolean;
  children: React.ReactNode;
}

/**
 * V11 标准包豪斯科学制图舞台外壳：
 * - 奶油纸底色 + 30px/120px 双层建筑网格 + 细墨外框
 * - 可选底部 12.5% 半透明奶油字幕带 + 红色关键词下划线高亮 + 4px 蓝色总进度条
 * - 按集隔离音轨自动挂载
 */
export const BauhausStage: React.FC<BauhausStageProps> = ({
  timeline,
  audioSrc,
  showOpeningHeader = true,
  showGrain = true,
  showSubtitle = true,
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const state = useElasticTimeline(timeline);
  const minorId = `g-minor-${uid}`;
  const majorId = `g-major-${uid}`;
  const clipId = `stage-safe-${uid}`;

  const resolvedAudio =
    audioSrc ?? (timeline.hasAudioTrack ? `audio/${timeline.episodeId}_mix_48k.wav` : '');

  const headerOpacity =
    showOpeningHeader && state.shotIndex === 0
      ? clamp(1 - Math.max(0, state.u - 0.78) / 0.22, 0, 1) * clamp(state.u * 4, 0, 1)
      : 0;

  return (
    <StageThemeProvider mode="bauhaus">
      <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily: FONT_CN }}>
        {resolvedAudio ? <Audio src={staticFile(resolvedAudio)} /> : null}

      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <pattern id={minorId} width={30} height={30} patternUnits="userSpaceOnUse">
            <path
              d="M 30 0 L 0 0 0 30"
              fill="none"
              stroke={C.ink}
              strokeWidth={1}
              strokeOpacity={0.05}
            />
          </pattern>
          <pattern id={majorId} width={120} height={120} patternUnits="userSpaceOnUse">
            <path
              d="M 120 0 L 0 0 0 120"
              fill="none"
              stroke={C.ink}
              strokeWidth={1.4}
              strokeOpacity={0.06}
            />
          </pattern>
          <clipPath id={clipId}>
            <rect x={24} y={24} width={1872} height={showSubtitle ? 920 : 1032} />
          </clipPath>
        </defs>

        <rect x={0} y={0} width={W} height={H} fill={C.paper} />
        <rect x={0} y={0} width={W} height={H} fill={`url(#${minorId})`} />
        <rect x={0} y={0} width={W} height={H} fill={`url(#${majorId})`} />
        <rect
          x={24}
          y={24}
          width={1872}
          height={1032}
          fill="none"
          stroke={C.ink}
          strokeOpacity={0.16}
          strokeWidth={1.5}
        />

        <g clipPath={`url(#${clipId})`}>{children}</g>

        {headerOpacity > 0.01 && (
          <g opacity={px(headerOpacity)}>
            <rect x={48} y={44} width={12} height={12} fill={C.red} />
            <rect x={66} y={44} width={12} height={12} fill={C.yellow} />
            <rect x={84} y={44} width={12} height={12} fill={C.blue} />
            <text
              x={110}
              y={56}
              fill={C.ink}
              fillOpacity={0.68}
              fontSize={16}
              fontWeight={700}
              letterSpacing={1.8}
            >
              {timeline.episodeId}
            </text>
            <text x={48} y={96} fill={C.ink} fontSize={32} fontWeight={900}>
              {timeline.title}
            </text>
          </g>
        )}
      </svg>

        {/* 极轻微纸张颗粒叠加（不影响旧版几何与字幕读取） */}
        {showGrain ? <StageGrain opacity={0.03} /> : null}

        {/* 可选底部 12.5% 安全字幕带 + 4px 蓝色总进度条 */}
        {showSubtitle ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '12.5%',
              backgroundColor: rgba(C.paper, 0.94),
              borderTop: `2px solid ${rgba(C.ink, 0.85)}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 108px 6px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                color: C.ink,
                fontSize: 31,
                fontWeight: 600,
                lineHeight: 1.38,
                letterSpacing: '0.02em',
                textAlign: 'center',
                fontFamily: FONT_CN,
              }}
            >
              {renderSubtitleTokens(state.shot.subtitleText, state.shot.emphasisWords)}
            </div>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 4,
                backgroundColor: rgba(C.ink, 0.12),
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${(state.totalProgress * 100).toFixed(2)}%`,
                  backgroundColor: C.blue,
                }}
              />
            </div>
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 4,
              backgroundColor: rgba(C.ink, 0.12),
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${(state.totalProgress * 100).toFixed(2)}%`,
                backgroundColor: C.blue,
              }}
            />
          </div>
        )}
      </AbsoluteFill>
    </StageThemeProvider>
  );
};

export interface PlaceProps {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  originX?: number;
  originY?: number;
  opacity?: number;
  children: React.ReactNode;
}

/** 将基于 1920x1080 全画布中心绘制的 BIO-* 资产转换到世界坐标 (x, y) */
export const Place: React.FC<PlaceProps> = ({
  x,
  y,
  scale = 1,
  rotate = 0,
  originX = 960,
  originY = 540,
  opacity = 1,
  children,
}) => {
  const op = clamp(opacity, 0, 1);
  if (op <= 0.005) return null;
  return (
    <g
      opacity={px(op)}
      transform={`translate(${px(x)}, ${px(y)}) rotate(${px(rotate)}) scale(${px(scale, 4)}) translate(${px(-originX)}, ${px(-originY)})`}
    >
      {children}
    </g>
  );
};

export interface Callout45Props {
  ax: number;
  ay: number;
  side?: 'left' | 'right';
  rise?: number;
  run?: number;
  up?: boolean;
  label: string;
  progress?: number;
  color?: string;
}

/**
 * 45° 斜折引线标注（内置视口安全框自动防裁切钳制：x ∈ [112, 1808], y ∈ [86, 892]）
 */
export const Callout45: React.FC<Callout45Props> = ({
  ax,
  ay,
  side = 'right',
  rise = 42,
  run = 68,
  up = true,
  label,
  progress = 1,
  color = C.ink,
}) => {
  const p = easeOutQuad(clamp(progress, 0, 1));
  if (p <= 0.01) return null;

  const estCharW = (ch: string) => (ch.charCodeAt(0) > 255 ? 21 : 12.5);
  const textW = Array.from(label).reduce<number>((s, c) => s + estCharW(c), 0);
  const boxW = Math.max(88, Math.ceil(textW + 30));
  const boxH = 38;

  const dirX = side === 'left' ? -1 : 1;
  const dirY = up ? -1 : 1;
  const rawKneeX = ax + dirX * rise;
  const rawKneeY = clamp(ay + dirY * rise, 86 + boxH / 2, 892 - boxH / 2);

  let boxX = side === 'right' ? rawKneeX + run : rawKneeX - run - boxW;
  boxX = clamp(boxX, 112, 1808 - boxW);
  const boxY = clamp(rawKneeY - boxH / 2, 86, 892 - boxH);
  const attachX = side === 'right' ? boxX : boxX + boxW;
  const attachY = boxY + boxH / 2;

  const k1 = clamp(p * 1.6, 0, 1);
  const k2 = clamp((p - 0.35) / 0.65, 0, 1);
  const curKneeX = ax + (rawKneeX - ax) * k1;
  const curKneeY = ay + (attachY - ay) * k1;
  const curEndX = rawKneeX + (attachX - rawKneeX) * k2;

  return (
    <g opacity={px(clamp(p * 2, 0, 1))}>
      <circle cx={px(ax)} cy={px(ay)} r={4.5} fill={color} />
      <path
        d={
          k2 > 0.01
            ? `M ${px(ax)} ${px(ay)} L ${px(rawKneeX)} ${px(attachY)} L ${px(curEndX)} ${px(attachY)}`
            : `M ${px(ax)} ${px(ay)} L ${px(curKneeX)} ${px(curKneeY)}`
        }
        fill="none"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {k2 > 0.2 && (
        <g opacity={px(clamp((k2 - 0.2) / 0.8, 0, 1))}>
          <rect
            x={px(boxX + 3)}
            y={px(boxY + 4)}
            width={boxW}
            height={boxH}
            rx={5}
            fill={C.ink}
            fillOpacity={0.12}
          />
          <rect
            x={px(boxX)}
            y={px(boxY)}
            width={boxW}
            height={boxH}
            rx={5}
            fill={C.paper}
            stroke={color}
            strokeWidth={2.2}
          />
          <text
            x={px(boxX + boxW / 2)}
            y={px(boxY + 25.5)}
            textAnchor="middle"
            fill={C.ink}
            fontSize={20}
            fontWeight={800}
            fontFamily={FONT_CN}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};
