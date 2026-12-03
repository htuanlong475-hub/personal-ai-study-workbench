import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import 'katex/dist/katex.min.css';
import { clamp, px } from '../../lib/anim';
import {
  StageThemeProvider,
  StageGrain,
  useElasticTimeline,
  type ElasticTimelineSpec,
} from '../../stage';
import { MATH_C, MATH_FONT } from './theme';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderDarkSubtitle(text: string, emphasisWords?: string[]): React.ReactNode {
  if (!emphasisWords || emphasisWords.length === 0) return text;
  const cleaned = emphasisWords.map((w) => w.trim()).filter(Boolean);
  if (cleaned.length === 0) return text;
  const sorted = [...cleaned].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'g');
  const set = new Set(cleaned);
  return text.split(re).map((part, i) =>
    set.has(part) ? (
      <span
        key={i}
        style={{
          color: MATH_C.amber,
          fontWeight: 700,
          textShadow: '0 0 18px rgba(251, 191, 36, 0.28)',
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

export interface DarkBoardStageProps {
  timeline: ElasticTimelineSpec;
  audioSrc?: string;
  showGrid?: boolean;
  showOpeningBadge?: boolean;
  showSubtitle?: boolean;
  eyebrow?: string;
  children: React.ReactNode;
}

/**
 * 3Blue1Brown 无边框无限黑板舞台：
 * - 深邃 #0B0E14 径向无限虚空 + StageThemeProvider(dark) + 0.03 极微胶片颗粒
 * - 零 HUD 边角取景框、零卡片框线，靠留白、字号对比与局部动态网格构图
 * - 极简左上角章节眉标 + 可选底部无边框羽化渐隐字幕带与 2px 细进度线
 */
export const DarkBoardStage: React.FC<DarkBoardStageProps> = ({
  timeline,
  audioSrc,
  showGrid = false,
  showOpeningBadge = false,
  showSubtitle = true,
  eyebrow,
  children,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const state = useElasticTimeline(timeline);
  const resolvedAudio =
    audioSrc ?? (timeline.hasAudioTrack ? `audio/${timeline.episodeId}_mix_48k.wav` : '');

  const badgeOp =
    showOpeningBadge && state.shotIndex === 0
      ? clamp(1 - Math.max(0, state.u - 0.8) / 0.2, 0, 1) * clamp(state.u * 4, 0, 1)
      : 0;

  return (
    <StageThemeProvider mode="dark">
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 86% 78% at 50% 44%, ${MATH_C.bgCenter} 0%, ${MATH_C.bg} 66%, ${MATH_C.bgVoid} 100%)`,
          fontFamily: MATH_FONT.cn,
          color: MATH_C.text,
          overflow: 'hidden',
        }}
      >
        {resolvedAudio ? <Audio src={staticFile(resolvedAudio)} /> : null}

        {/* 可选径向淡出背景参考网格（默认关闭，交由 CoordinatePlane 等几何舞台自带网格） */}
        {showGrid ? (
          <svg
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <defs>
              <pattern id={`math-grid-60-${uid}`} width={60} height={60} patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(148, 163, 184, 0.045)" strokeWidth={1} />
              </pattern>
              <pattern id={`math-grid-240-${uid}`} width={240} height={240} patternUnits="userSpaceOnUse">
                <path d="M 240 0 L 0 0 0 240" fill="none" stroke="rgba(148, 163, 184, 0.09)" strokeWidth={1.1} />
              </pattern>
              <radialGradient id={`stage-fade-${uid}`} cx="50%" cy="46%" r="54%">
                <stop offset="0%" stopColor="white" stopOpacity={1} />
                <stop offset="68%" stopColor="white" stopOpacity={0.55} />
                <stop offset="100%" stopColor="white" stopOpacity={0} />
              </radialGradient>
              <mask id={`stage-mask-${uid}`}>
                <rect width={1920} height={1080} fill={`url(#stage-fade-${uid})`} />
              </mask>
            </defs>
            <g mask={`url(#stage-mask-${uid})`}>
              <rect width={1920} height={1080} fill={`url(#math-grid-60-${uid})`} />
              <rect width={1920} height={1080} fill={`url(#math-grid-240-${uid})`} />
            </g>
          </svg>
        ) : null}

        {/* 极简左上角无边框章节眉标 */}
        {eyebrow ? (
          <div
            style={{
              position: 'absolute',
              top: 26,
              left: 72,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: MATH_FONT.mono,
              fontSize: 13.5,
              fontWeight: 600,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: MATH_C.muted,
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                width: 16,
                height: 1.5,
                backgroundColor: MATH_C.cyan,
                display: 'inline-block',
                opacity: 0.8,
              }}
            />
            {eyebrow}
          </div>
        ) : null}

        {/* 主舞台内容 */}
        <div style={{ position: 'absolute', inset: 0 }}>{children}</div>

        {/* 可选首镜纯排版微标（无边框无胶囊） */}
        {badgeOp > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              top: 26,
              right: 72,
              opacity: Number(px(badgeOp * 0.72)),
              fontFamily: MATH_FONT.mono,
              fontSize: 13.5,
              color: MATH_C.muted,
              letterSpacing: '0.1em',
              pointerEvents: 'none',
            }}
          >
            {timeline.episodeId}
          </div>
        ) : null}

        {/* 超细物理颗粒质感层 */}
        <StageGrain opacity={0.03} />

        {/* 底部无边框羽化字幕带（可通过 showSubtitle=false 隐去，保留 2px 细进度线） */}
        {showSubtitle ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 134,
              background:
                'linear-gradient(180deg, rgba(11, 14, 20, 0) 0%, rgba(8, 11, 16, 0.84) 42%, rgba(7, 10, 15, 0.96) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '12px 128px 10px',
              boxSizing: 'border-box',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                color: MATH_C.text,
                fontSize: 31,
                fontWeight: 500,
                lineHeight: 1.42,
                letterSpacing: '0.025em',
                textAlign: 'center',
                fontFamily: MATH_FONT.cn,
                textShadow: '0 2px 14px rgba(7, 10, 15, 0.92)',
              }}
            >
              {renderDarkSubtitle(state.shot.subtitleText, state.shot.emphasisWords)}
            </div>
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 2,
            backgroundColor: 'rgba(148, 163, 184, 0.1)',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${(state.totalProgress * 100).toFixed(2)}%`,
              background: `linear-gradient(90deg, ${MATH_C.cyan}, ${MATH_C.violet})`,
              opacity: 0.85,
            }}
          />
        </div>
      </AbsoluteFill>
    </StageThemeProvider>
  );
};
