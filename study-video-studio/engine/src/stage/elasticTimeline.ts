import { useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp, easeOutQuad, type EaseFn } from '../lib/anim';
import { easeSnapOut } from '../motion/curves';

export interface TimelineCue {
  id: string;
  atRatio: number;
  atWord?: string;
}

export interface SfxCue {
  id: string;
  atRatio: number;
  atCue?: string;
  atWord?: string;
}

export interface ElasticShotSpec {
  shotId: string;
  beats: number;
  holdBeats?: number;
  carryOver?: boolean;
  cam?: string;
  subtitleText: string;
  ttsText?: string;
  emphasisWords?: string[];
  cues?: TimelineCue[];
  sfx?: SfxCue[];
}

export interface ElasticTimelineSpec {
  episodeId: string;
  title: string;
  complexity?: 'L1' | 'L2' | 'L3';
  fps?: number;
  bpm?: number;
  timingMode?: string;
  voicePreset?: string;
  hasAudioTrack?: boolean;
  totalBeats?: number;
  totalSec?: number;
  totalFrames?: number;
  shots: ElasticShotSpec[];
}

export interface ResolvedElasticShot extends ElasticShotSpec {
  index: number;
  startBeat: number;
  endBeat: number;
  actionBeats: number;
  resolvedHoldBeats: number;
}

export interface ElasticTimelineState {
  frame: number;
  fps: number;
  beat: number;
  totalBeats: number;
  totalProgress: number;
  shotIndex: number;
  shot: ResolvedElasticShot;
  shots: ResolvedElasticShot[];
  localBeat: number;
  /** 镜内有效动作归一化进度 0..1（进入 holdBeats 后恒定保持 1.0，换真声改 beats 零代码自适应） */
  u: number;
  /** 镜尾呼吸定格区进度 0..1 */
  holdProgress: number;
  /** 镜尾退场归一化进度 0..1（优先跟踪 holdProgress；无 holdBeats 时取末尾 15% 防止切镜冻住） */
  exitU: number;
  /** 确定性 3 秒循环常驻相位 0..1，用于持续环境呼吸与微弱脉动 */
  idlePhase: number;
}

export function resolveShots(timeline: ElasticTimelineSpec): {
  shots: ResolvedElasticShot[];
  totalBeats: number;
} {
  let acc = 0;
  const resolved: ResolvedElasticShot[] = timeline.shots.map((sh, idx) => {
    const beats = Math.max(2, sh.beats);
    const hold = Math.min(beats - 1, Math.max(0, sh.holdBeats ?? 1));
    const actionBeats = Math.max(1, beats - hold);
    const item: ResolvedElasticShot = {
      ...sh,
      index: idx,
      startBeat: acc,
      endBeat: acc + beats,
      actionBeats,
      resolvedHoldBeats: hold,
    };
    acc += beats;
    return item;
  });
  return { shots: resolved, totalBeats: Math.max(2, acc) };
}

export function computeTimelineFrames(timeline: ElasticTimelineSpec): number {
  const fps = timeline.fps ?? 30;
  const bpm = timeline.bpm ?? 120;
  const framesPerBeat = Math.round((60 / bpm) * fps);
  const { totalBeats } = resolveShots(timeline);
  return Math.max(fps, totalBeats * framesPerBeat);
}

/** 将镜内归一化进度 u ∈ [0,1] 截取子区间 [r0, r1] 并施加缓动 */
export function sub(
  u: number,
  r0: number,
  r1: number,
  fn: EaseFn = easeOutQuad,
): number {
  if (r1 <= r0) return u >= r1 ? 1 : 0;
  return fn(clamp((u - r0) / (r1 - r0), 0, 1));
}

/** 读取镜头中指定词级卡点 cue 的归一化起始比，并钳制在 [0, 0.96] */
export function cue(shot: ElasticShotSpec, cueId: string, fallback = 0.35): number {
  const ratio = shot.cues?.find((c) => c.id === cueId)?.atRatio ?? fallback;
  return clamp(ratio, 0, 0.96);
}

/** 基于词级卡点 cueId 截取动画触发时间窗并返回缓动进度 0..1 */
export function cueWindow(
  shot: ElasticShotSpec,
  u: number,
  cueId: string,
  span = 0.28,
  fn: EaseFn = easeSnapOut,
  fallback = 0.35,
): number {
  const start = cue(shot, cueId, fallback);
  const end = Math.min(1, start + Math.max(0.08, span));
  return sub(u, start, end, fn);
}

export function useElasticTimeline(timeline: ElasticTimelineSpec): ElasticTimelineState {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bpm = timeline.bpm ?? 120;
  const beatSec = 60 / bpm;
  const beat = frame / fps / beatSec;

  const { shots, totalBeats } = resolveShots(timeline);
  let active = shots[shots.length - 1];
  for (let i = 0; i < shots.length; i++) {
    if (beat < shots[i].endBeat || i === shots.length - 1) {
      active = shots[i];
      break;
    }
  }

  const localBeat = Math.max(0, beat - active.startBeat);
  const u = clamp(localBeat / active.actionBeats, 0, 1);
  const holdProgress =
    active.resolvedHoldBeats > 0
      ? clamp((localBeat - active.actionBeats) / active.resolvedHoldBeats, 0, 1)
      : 1;
  const shotSpanBeats = Math.max(1, active.endBeat - active.startBeat);
  const exitU =
    active.resolvedHoldBeats > 0
      ? holdProgress
      : clamp((localBeat / shotSpanBeats - 0.85) / 0.15, 0, 1);
  const cycleFrames = Math.max(1, fps * 3);
  const idlePhase = (frame % cycleFrames) / cycleFrames;

  return {
    frame,
    fps,
    beat,
    totalBeats,
    totalProgress: clamp(beat / totalBeats, 0, 1),
    shotIndex: active.index,
    shot: active,
    shots,
    localBeat,
    u,
    holdProgress,
    exitU,
    idlePhase,
  };
}
