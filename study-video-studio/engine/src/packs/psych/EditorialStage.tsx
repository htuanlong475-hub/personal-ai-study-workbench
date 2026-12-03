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
import { PSYCH_C, PSYCH_FONT } from './theme';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderEditorialSubtitle(text: string, emphasisWords?: string[]): React.ReactNode {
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
          color: PSYCH_C.terracotta,
          fontWeight: 800,
          borderBottom: `2px solid rgba(200, 90, 58, 0.45)`,
          paddingBottom: 1,
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

export interface EditorialStageProps {
  timeline: ElasticTimelineSpec;
  audioSrc?: string;
  issueLabel?: string;
  /** 是否显示底部字幕带（默认 true；纯视觉放映可设为 false） */
  showSubtitle?: boolean;
  children: React.ReactNode;
}

/**
 * 暖白杂志编辑部风无框舞台（Nature Reviews / Vox 精装学术期刊美学）：
 * - 暖白档案纸底 #FAF9F6 + StageThemeProvider(editorial) + 超细纸张纹理 StageGrain
 * - 无外框盒子：仅保留顶部极细刊头分隔线与可选底部暖纸字幕带
 */
export const EditorialStage: React.FC<EditorialStageProps> = ({
  timeline,
  audioSrc,
  issueLabel = 'COGNITIVE & NEURAL SCIENCE',
  showSubtitle = true,
  children,
}) => {
  const state = useElasticTimeline(timeline);
  const resolvedAudio =
    audioSrc ?? (timeline.hasAudioTrack ? `audio/${timeline.episodeId}_mix_48k.wav` : '');

  const topFade = clamp(state.totalProgress * 20, 0.72, 1);

  return (
    <StageThemeProvider mode="editorial">
      <AbsoluteFill
        style={{
          backgroundColor: PSYCH_C.bg,
          fontFamily: PSYCH_FONT.cn,
          color: PSYCH_C.ink,
          overflow: 'hidden',
        }}
      >
        {resolvedAudio ? <Audio src={staticFile(resolvedAudio)} /> : null}

        {/* 极简期刊顶部细线刊头（无外框，直接浮于暖纸之上） */}
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 72,
            right: 72,
            paddingBottom: 8,
            borderBottom: `1px solid ${PSYCH_C.hairline}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: Number(px(topFade * 0.78)),
            fontFamily: PSYCH_FONT.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: PSYCH_C.muted,
            pointerEvents: 'none',
          }}
        >
          <span>{issueLabel}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: PSYCH_C.terracotta }}>§</span>
            <span>{timeline.episodeId}</span>
          </span>
        </div>

        {/* 主舞台内容 */}
        <div style={{ position: 'absolute', inset: 0 }}>{children}</div>

        {/* 底部暖纸期刊字幕带（showSubtitle=false 时仅保留极细进度条） */}
        {showSubtitle ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 132,
              backgroundColor: 'rgba(250, 249, 246, 0.96)',
              borderTop: `1px solid ${PSYCH_C.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 124px 6px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                color: PSYCH_C.ink,
                fontSize: 31,
                fontWeight: 600,
                lineHeight: 1.44,
                letterSpacing: '0.015em',
                textAlign: 'center',
                fontFamily: PSYCH_FONT.cn,
              }}
            >
              {renderEditorialSubtitle(state.shot.subtitleText, state.shot.emphasisWords)}
            </div>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 2.5,
                backgroundColor: 'rgba(28, 36, 48, 0.06)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${(state.totalProgress * 100).toFixed(2)}%`,
                  backgroundColor: PSYCH_C.navy,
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
              height: 2.5,
              backgroundColor: 'rgba(28, 36, 48, 0.06)',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${(state.totalProgress * 100).toFixed(2)}%`,
                backgroundColor: PSYCH_C.navy,
              }}
            />
          </div>
        )}

        {/* 超微纸张颗粒质感（置于顶层且无指针拦截） */}
        <StageGrain opacity={0.04} />
      </AbsoluteFill>
    </StageThemeProvider>
  );
};
