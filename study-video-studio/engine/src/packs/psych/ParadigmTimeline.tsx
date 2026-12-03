import React from 'react';
import { clamp, easeOutCubic } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export type TrialIconKind = 'fixation' | 'stimulus' | 'mask' | 'choice' | 'eye' | 'feedback' | 'corridor';

export interface ParadigmStep {
  title: string;
  duration?: string;
  caption: string;
  icon: TrialIconKind;
  accent?: string;
}

export interface ParadigmTimelineProps {
  title?: string;
  steps: ParadigmStep[];
  /** 当前推进进度 0..1（自动高亮对应阶段与时间轴游标） */
  progress?: number;
  activeIndex?: number;
}

const MiniIcon: React.FC<{ kind: TrialIconKind; color: string }> = ({ kind, color }) => {
  if (kind === 'fixation') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill="#1E2530" />
        <line x1={26} y1={17} x2={26} y2={35} stroke="#FAF9F6" strokeWidth={2.8} strokeLinecap="round" />
        <line x1={17} y1={26} x2={35} y2={26} stroke="#FAF9F6" strokeWidth={2.8} strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'stimulus') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill="#1E2530" />
        <circle cx={26} cy={26} r={11} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={2.2} />
        <circle cx={26} cy={26} r={4.2} fill="#FAF9F6" />
        <path d="M 33 20 L 40 15" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'corridor') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill={PSYCH_C.bgSoft} stroke={color} strokeWidth={1.2} />
        <rect x={14} y={14} width={9} height={9} rx={1.5} fill={PSYCH_C.terracotta} opacity={0.85} />
        <rect x={29} y={28} width={9} height={9} rx={1.5} fill={PSYCH_C.terracotta} opacity={0.85} />
        <path d="M 10 40 Q 26 30, 26 22 T 42 11" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'mask') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill={PSYCH_C.bgSoft} stroke={color} strokeWidth={1.2} />
        <path d="M 14 14 L 38 38 M 38 14 L 14 38" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        <circle cx={26} cy={26} r={13} fill="none" stroke={color} strokeDasharray="3 3" strokeWidth={1.5} />
      </svg>
    );
  }
  if (kind === 'choice') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill={PSYCH_C.bgSoft} stroke={color} strokeWidth={1.2} />
        <rect x={10} y={18} width={14} height={16} rx={2} fill={color} />
        <rect x={28} y={18} width={14} height={16} rx={2} fill={PSYCH_C.bg} stroke={color} strokeWidth={1.6} />
        <text x={17} y={30} textAnchor="middle" fill={PSYCH_C.bg} fontSize={12} fontWeight={800}>L</text>
        <text x={35} y={30} textAnchor="middle" fill={color} fontSize={12} fontWeight={800}>R</text>
      </svg>
    );
  }
  if (kind === 'eye') {
    return (
      <svg width={44} height={44} viewBox="0 0 52 52">
        <rect x={4} y={4} width={44} height={44} rx={4} fill={PSYCH_C.bgSoft} stroke={color} strokeWidth={1.2} />
        <path d="M 10 26 Q 26 12, 42 26 Q 26 40, 10 26 Z" fill={PSYCH_C.bg} stroke={color} strokeWidth={2} />
        <circle cx={26} cy={26} r={5.5} fill={color} />
      </svg>
    );
  }
  return (
    <svg width={44} height={44} viewBox="0 0 52 52">
      <rect x={4} y={4} width={44} height={44} rx={4} fill={PSYCH_C.bgSoft} stroke={color} strokeWidth={1.2} />
      <path d="M 15 27 L 23 35 L 38 18" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/**
 * 经典认知/实验心理学范式试次时间轴（无外框编辑排版版）：
 * - 直接落于 #FAF9F6 暖白纸面，以 Booktabs 上下细线 + 2px 顶色标尺表达试次流转
 */
export const ParadigmTimeline: React.FC<ParadigmTimelineProps> = ({
  title,
  steps,
  progress = 1,
  activeIndex,
}) => {
  const p = clamp(progress, 0, 1);
  const resolvedActive = activeIndex ?? Math.min(steps.length - 1, Math.floor(p * steps.length));

  return (
    <div
      style={{
        width: '100%',
        borderTop: `1.5px solid ${PSYCH_C.ink}`,
        borderBottom: `1px solid ${PSYCH_C.border}`,
        padding: '12px 0 14px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {title ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontFamily: PSYCH_FONT.serif, fontSize: 16.5, fontWeight: 800, color: PSYCH_C.ink }}>
            {title}
          </div>
          <div
            style={{
              fontFamily: PSYCH_FONT.mono,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: PSYCH_C.muted,
            }}
          >
            TRIAL SEQUENCE →
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', alignItems: 'stretch', gap: 18 }}>
        {steps.map((st, idx) => {
          const stepRev = easeOutCubic(clamp((p * steps.length - idx * 0.7) / 0.8, 0, 1));
          const isAct = idx <= resolvedActive;
          const isCur = idx === resolvedActive;
          const col = st.accent || PSYCH_C.navy;
          return (
            <React.Fragment key={idx}>
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  opacity: Math.max(0.32, stepRev),
                  borderTop: `2.5px solid ${isCur ? col : isAct ? PSYCH_C.border : PSYCH_C.hairline}`,
                  paddingTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ flexShrink: 0 }}>
                  <MiniIcon kind={st.icon} color={col} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 3 }}>
                    <span
                      style={{
                        fontFamily: PSYCH_FONT.cn,
                        fontSize: 16.5,
                        fontWeight: 800,
                        color: isAct ? PSYCH_C.ink : PSYCH_C.muted,
                      }}
                    >
                      {st.title}
                    </span>
                    {st.duration ? (
                      <span
                        style={{
                          fontFamily: PSYCH_FONT.mono,
                          fontSize: 12,
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: col,
                        }}
                      >
                        {st.duration}
                      </span>
                    ) : null}
                  </div>
                  <div style={{ fontFamily: PSYCH_FONT.cn, fontSize: 14, color: PSYCH_C.muted, lineHeight: 1.4 }}>
                    {st.caption}
                  </div>
                </div>
              </div>
              {idx < steps.length - 1 ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    color: isAct ? PSYCH_C.navy : PSYCH_C.border,
                    fontFamily: PSYCH_FONT.mono,
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                >
                  →
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
